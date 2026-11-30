from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from accounts.models import Role
from accounts.permissions import IsHRStaff

from .models import ApplicationStatus, ApplicationStatusHistory, CandidateProfile
from .pk_format import is_placeholder_cnic, normalize_cnic, normalize_pk_mobile

User = get_user_model()


class InviteCandidateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    department = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    position_applied = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    cnic = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value.lower()

    def validate_phone(self, value):
        return normalize_pk_mobile(value)

    def validate_cnic(self, value):
        value = normalize_cnic(value)
        if value and not is_placeholder_cnic(value) and CandidateProfile.objects.filter(cnic=value).exists():
            raise serializers.ValidationError("A candidate with this CNIC already exists.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]
        password = validated_data.pop("password")
        department = validated_data.get("department", "")
        position_applied = validated_data.get("position_applied", "")
        cnic = (validated_data.get("cnic") or "").strip()
        if not cnic or is_placeholder_cnic(cnic):
            # Placeholder until the candidate replaces it while filling the form
            seq = CandidateProfile.objects.count() + 1
            cnic = f"TMP{seq:012d}"[:15]
            while CandidateProfile.objects.filter(cnic=cnic).exists():
                seq += 1
                cnic = f"TMP{seq:012d}"[:15]

        phone = normalize_pk_mobile(validated_data.get("phone", ""))

        user = User.objects.create_user(
            email=validated_data["email"],
            password=password,
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
            phone=phone,
            role=Role.CANDIDATE,
            department=department,
        )

        full_name = f"{user.first_name} {user.last_name}".strip()
        candidate = CandidateProfile.objects.create(
            user=user,
            full_name=full_name,
            cnic=cnic,
            email=user.email,
            personal_contact=phone,
            department=department,
            position_applied=position_applied,
            status=ApplicationStatus.DRAFT,
        )
        ApplicationStatusHistory.objects.create(
            candidate=candidate,
            from_status="",
            to_status=ApplicationStatus.DRAFT,
            changed_by=request.user,
            notes="Candidate invited to fill onboarding form from home",
        )
        return {
            "user": user,
            "candidate": candidate,
            "temporary_password": password,
        }
