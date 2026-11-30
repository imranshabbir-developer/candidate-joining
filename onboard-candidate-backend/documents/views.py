from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated

from accounts.models import Role

from .models import Document
from .serializers import DocumentSerializer, DocumentUploadSerializer


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.select_related("candidate", "uploaded_by").all()
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [IsAuthenticated]
    filterset_fields = ["candidate", "doc_type"]
    search_fields = ["title", "original_name", "candidate__full_name"]
    ordering_fields = ["created_at", "doc_type"]

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return DocumentUploadSerializer
        return DocumentSerializer

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == Role.CANDIDATE:
            return qs.filter(candidate__user=user)
        if user.role == Role.DEPT_HEAD and user.department:
            return qs.filter(candidate__department=user.department)
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        candidate = serializer.validated_data["candidate"]
        if user.role == Role.CANDIDATE and candidate.user_id != user.id:
            raise PermissionDenied("You can only upload documents for your own application.")
        serializer.save(uploaded_by=user)

    def perform_destroy(self, instance):
        user = self.request.user
        if user.role == Role.CANDIDATE and instance.candidate.user_id != user.id:
            raise PermissionDenied("You can only delete your own documents.")
        if user.role == Role.DEPT_HEAD:
            raise PermissionDenied("Department heads cannot delete documents.")
        instance.delete()
