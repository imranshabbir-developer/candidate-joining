from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import Role
from accounts.permissions import IsHRStaff
from accounts.serializers import UserSerializer

from .invite import InviteCandidateSerializer
from .models import ApplicationStatus, ApplicationStatusHistory, CandidateProfile
from .serializers import (
    CandidateDetailSerializer,
    CandidateListSerializer,
    StatusTransitionSerializer,
)


class CandidateViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filterset_fields = ["status", "department", "gender", "marital_status"]
    search_fields = ["full_name", "cnic", "email", "personal_contact", "position_applied"]
    ordering_fields = ["full_name", "created_at", "updated_at", "submitted_at", "status"]

    def get_queryset(self):
        user = self.request.user
        qs = CandidateProfile.objects.prefetch_related(
            "languages",
            "educations",
            "experiences",
            "blood_relatives",
            "ips_references",
            "hobbies",
            "documents",
            "status_history",
        ).select_related("user", "reviewed_by")
        if user.role == Role.CANDIDATE:
            return qs.filter(user=user)
        if user.role == Role.DEPT_HEAD and user.department:
            return qs.filter(department=user.department)
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return CandidateListSerializer
        return CandidateDetailSerializer

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == Role.CANDIDATE:
            if CandidateProfile.objects.filter(user=user).exists():
                raise PermissionDenied("You already have an onboarding application.")
            serializer.save(user=user, email=serializer.validated_data.get("email") or user.email)
        else:
            serializer.save()

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        if user.role == Role.CANDIDATE and instance.status != ApplicationStatus.DRAFT:
            from rest_framework.exceptions import ValidationError

            raise ValidationError("Submitted applications cannot be edited by candidates.")
        serializer.save()

    @action(detail=True, methods=["post"])
    def transition(self, request, pk=None):
        candidate = self.get_object()
        serializer = StatusTransitionSerializer(
            data=request.data,
            context={"request": request, "candidate": candidate},
        )
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        notes = serializer.validated_data.get("notes", "")
        old_status = candidate.status

        candidate.status = new_status
        if new_status == ApplicationStatus.SUBMITTED:
            candidate.submitted_at = timezone.now()
        if new_status in {
            ApplicationStatus.UNDER_REVIEW,
            ApplicationStatus.DOCUMENTS_VERIFIED,
            ApplicationStatus.APPROVED,
            ApplicationStatus.REJECTED,
        }:
            candidate.reviewed_by = request.user
            candidate.reviewed_at = timezone.now()
            if notes:
                candidate.review_notes = notes
        candidate.save()

        ApplicationStatusHistory.objects.create(
            candidate=candidate,
            from_status=old_status,
            to_status=new_status,
            changed_by=request.user,
            notes=notes,
        )
        return Response(CandidateDetailSerializer(candidate, context={"request": request}).data)

    @action(detail=False, methods=["get"])
    def my_application(self, request):
        if request.user.role != Role.CANDIDATE:
            return Response({"detail": "Only candidates have a personal application."}, status=status.HTTP_400_BAD_REQUEST)
        candidate = self.get_queryset().first()
        if not candidate:
            return Response({"detail": "No application found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(CandidateDetailSerializer(candidate, context={"request": request}).data)

    @action(detail=False, methods=["post"], permission_classes=[IsHRStaff])
    def invite(self, request):
        """HR invites a candidate to fill the onboarding form from home."""
        serializer = InviteCandidateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        candidate = result["candidate"]
        return Response(
            {
                "message": "Candidate invited successfully. Share the login credentials so they can fill the form from home.",
                "login_email": result["user"].email,
                "temporary_password": result["temporary_password"],
                "user": UserSerializer(result["user"]).data,
                "candidate": CandidateDetailSerializer(candidate, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )
