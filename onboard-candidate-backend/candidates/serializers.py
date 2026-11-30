from django.utils import timezone
from rest_framework import serializers

from documents.models import Document
from documents.serializers import DocumentSerializer

from .models import (
    ApplicationStatus,
    ApplicationStatusHistory,
    BloodRelative,
    CandidateProfile,
    Education,
    Hobby,
    IPSReference,
    LanguageSkill,
    ProfessionalExperience,
)
from .pk_format import is_valid_cnic, normalize_cnic, normalize_pk_mobile


class LanguageSkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = LanguageSkill
        fields = ("id", "language", "proficiency", "order")
        read_only_fields = ("id",)


class EducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Education
        fields = (
            "id",
            "institution",
            "degree_certificate",
            "from_date",
            "to_date",
            "percentage_cgpa",
            "order",
        )
        read_only_fields = ("id",)


class ProfessionalExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProfessionalExperience
        fields = (
            "id",
            "organization",
            "position_held",
            "from_date",
            "to_date",
            "reason_of_leaving",
            "starting_salary",
            "leaving_salary",
            "order",
        )
        read_only_fields = ("id",)


class BloodRelativeSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodRelative
        fields = (
            "id",
            "name",
            "pseudo",
            "employment_status",
            "designation",
            "department",
            "relation",
        )
        read_only_fields = ("id",)


class IPSReferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = IPSReference
        fields = (
            "id",
            "name",
            "pseudo",
            "duration",
            "designation",
            "department",
            "relation",
        )
        read_only_fields = ("id",)


class HobbySerializer(serializers.ModelSerializer):
    class Meta:
        model = Hobby
        fields = ("id", "title", "description")
        read_only_fields = ("id",)


class ApplicationStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()
    from_status_display = serializers.CharField(source="get_from_status_display", read_only=True)
    to_status_display = serializers.CharField(source="get_to_status_display", read_only=True)

    class Meta:
        model = ApplicationStatusHistory
        fields = (
            "id",
            "from_status",
            "from_status_display",
            "to_status",
            "to_status_display",
            "changed_by",
            "changed_by_name",
            "notes",
            "created_at",
        )

    def get_changed_by_name(self, obj):
        return obj.changed_by.full_name if obj.changed_by else None


class CandidateListSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    documents_count = serializers.SerializerMethodField()

    class Meta:
        model = CandidateProfile
        fields = (
            "id",
            "full_name",
            "cnic",
            "email",
            "personal_contact",
            "gender",
            "department",
            "position_applied",
            "status",
            "status_display",
            "expected_salary",
            "documents_count",
            "submitted_at",
            "created_at",
            "updated_at",
        )

    def get_documents_count(self, obj):
        return obj.documents.count()


class CandidateDetailSerializer(serializers.ModelSerializer):
    languages = LanguageSkillSerializer(many=True, required=False)
    educations = EducationSerializer(many=True, required=False)
    experiences = ProfessionalExperienceSerializer(many=True, required=False)
    blood_relatives = BloodRelativeSerializer(many=True, required=False)
    ips_references = IPSReferenceSerializer(many=True, required=False)
    hobbies = HobbySerializer(many=True, required=False)
    documents = DocumentSerializer(many=True, read_only=True)
    status_history = ApplicationStatusHistorySerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = CandidateProfile
        fields = (
            "id",
            "user",
            "full_name",
            "cnic",
            "gender",
            "father_name",
            "religion",
            "blood_group",
            "date_of_birth",
            "email",
            "personal_contact",
            "emergency_contact_1",
            "emergency_relation_1",
            "emergency_contact_2",
            "emergency_relation_2",
            "marital_status",
            "present_address",
            "permanent_address",
            "medical_history",
            "total_experience_years",
            "total_experience_months",
            "hobbies_description",
            "expected_salary",
            "declaration_accepted",
            "signature_name",
            "signed_at",
            "status",
            "status_display",
            "department",
            "position_applied",
            "review_notes",
            "reviewed_by",
            "reviewed_by_name",
            "reviewed_at",
            "created_at",
            "updated_at",
            "submitted_at",
            "languages",
            "educations",
            "experiences",
            "blood_relatives",
            "ips_references",
            "hobbies",
            "documents",
            "status_history",
        )
        read_only_fields = (
            "id",
            "status",
            "reviewed_by",
            "reviewed_at",
            "created_at",
            "updated_at",
            "submitted_at",
        )

    def get_reviewed_by_name(self, obj):
        return obj.reviewed_by.full_name if obj.reviewed_by else None

    def validate_cnic(self, value):
        normalized = normalize_cnic(value)
        if normalized and not normalized.upper().startswith("TMP"):
            qs = CandidateProfile.objects.filter(cnic=normalized)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("A candidate with this CNIC already exists.")
        return normalized

    def validate_personal_contact(self, value):
        return normalize_pk_mobile(value)

    def validate_emergency_contact_1(self, value):
        return normalize_pk_mobile(value)

    def validate_emergency_contact_2(self, value):
        return normalize_pk_mobile(value)

    def _sync_children(self, candidate, nested_data):
        mapping = [
            ("languages", LanguageSkill, LanguageSkillSerializer),
            ("educations", Education, EducationSerializer),
            ("experiences", ProfessionalExperience, ProfessionalExperienceSerializer),
            ("blood_relatives", BloodRelative, BloodRelativeSerializer),
            ("ips_references", IPSReference, IPSReferenceSerializer),
            ("hobbies", Hobby, HobbySerializer),
        ]
        for field, model, _ in mapping:
            if field not in nested_data:
                continue
            items = nested_data[field]
            model.objects.filter(candidate=candidate).delete()
            for idx, item in enumerate(items):
                item = dict(item)
                item.pop("id", None)
                if "order" not in item and hasattr(model, "order"):
                    item["order"] = idx
                model.objects.create(candidate=candidate, **item)

    def create(self, validated_data):
        nested = {
            key: validated_data.pop(key, [])
            for key in (
                "languages",
                "educations",
                "experiences",
                "blood_relatives",
                "ips_references",
                "hobbies",
            )
        }
        candidate = CandidateProfile.objects.create(**validated_data)
        self._sync_children(candidate, nested)
        ApplicationStatusHistory.objects.create(
            candidate=candidate,
            from_status="",
            to_status=candidate.status,
            changed_by=self.context["request"].user,
            notes="Application created",
        )
        return candidate

    def update(self, instance, validated_data):
        nested = {}
        for key in (
            "languages",
            "educations",
            "experiences",
            "blood_relatives",
            "ips_references",
            "hobbies",
        ):
            if key in validated_data:
                nested[key] = validated_data.pop(key)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if nested:
            self._sync_children(instance, nested)
        return instance


class StatusTransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=ApplicationStatus.choices)
    notes = serializers.CharField(required=False, allow_blank=True, default="")

    ALLOWED = {
        ApplicationStatus.DRAFT: {ApplicationStatus.SUBMITTED},
        ApplicationStatus.SUBMITTED: {ApplicationStatus.UNDER_REVIEW, ApplicationStatus.DRAFT},
        ApplicationStatus.UNDER_REVIEW: {
            ApplicationStatus.DOCUMENTS_VERIFIED,
            ApplicationStatus.REJECTED,
            ApplicationStatus.SUBMITTED,
        },
        ApplicationStatus.DOCUMENTS_VERIFIED: {
            ApplicationStatus.APPROVED,
            ApplicationStatus.REJECTED,
            ApplicationStatus.UNDER_REVIEW,
        },
        ApplicationStatus.APPROVED: set(),
        ApplicationStatus.REJECTED: {ApplicationStatus.UNDER_REVIEW},
    }

    def validate(self, attrs):
        candidate = self.context["candidate"]
        new_status = attrs["status"]
        allowed = self.ALLOWED.get(candidate.status, set())
        user = self.context["request"].user

        if new_status == ApplicationStatus.SUBMITTED and candidate.status == ApplicationStatus.DRAFT:
            if not candidate.declaration_accepted:
                raise serializers.ValidationError({"declaration_accepted": "Declaration must be accepted before submit."})
            if not is_valid_cnic(candidate.cnic):
                raise serializers.ValidationError(
                    {"cnic": "Enter a valid CNIC as XXXXX-XXXXXXX-X (13 digits) before submit."}
                )
            # Normalize contacts if still unformatted
            candidate.cnic = normalize_cnic(candidate.cnic)
            candidate.personal_contact = normalize_pk_mobile(candidate.personal_contact)
            candidate.emergency_contact_1 = normalize_pk_mobile(candidate.emergency_contact_1)
            candidate.emergency_contact_2 = normalize_pk_mobile(candidate.emergency_contact_2)
            candidate.save(
                update_fields=[
                    "cnic",
                    "personal_contact",
                    "emergency_contact_1",
                    "emergency_contact_2",
                    "updated_at",
                ]
            )
            return attrs

        if user.role == "candidate":
            if not (candidate.status == ApplicationStatus.DRAFT and new_status == ApplicationStatus.SUBMITTED):
                raise serializers.ValidationError("Candidates can only submit a draft application.")
            return attrs

        if new_status not in allowed and not (user.is_hr and new_status != candidate.status):
            if new_status not in allowed:
                raise serializers.ValidationError(
                    f"Cannot transition from {candidate.status} to {new_status}."
                )
        return attrs
