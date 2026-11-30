from django.conf import settings
from django.db import models


class ApplicationStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    SUBMITTED = "submitted", "Submitted"
    UNDER_REVIEW = "under_review", "Under Review"
    DOCUMENTS_VERIFIED = "documents_verified", "Documents Verified"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


class Gender(models.TextChoices):
    MALE = "male", "Male"
    FEMALE = "female", "Female"
    OTHER = "other", "Other"


class MaritalStatus(models.TextChoices):
    SINGLE = "single", "Single"
    MARRIED = "married", "Married"
    DIVORCED = "divorced", "Divorced"
    WIDOWED = "widowed", "Widowed"


class LanguageProficiency(models.TextChoices):
    POOR = "poor", "Poor"
    FAIR = "fair", "Fair"
    EXCELLENT = "excellent", "Excellent"


class EmploymentStatus(models.TextChoices):
    CURRENT = "current", "Current"
    FORMER = "former", "Former"


class CandidateProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="candidate_profile",
        null=True,
        blank=True,
    )
    # Personal
    full_name = models.CharField(max_length=200)
    cnic = models.CharField(max_length=15, unique=True)
    gender = models.CharField(max_length=10, choices=Gender.choices, blank=True)
    father_name = models.CharField(max_length=200, blank=True)
    religion = models.CharField(max_length=100, blank=True)
    blood_group = models.CharField(max_length=10, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    email = models.EmailField()
    personal_contact = models.CharField(max_length=30, blank=True)
    emergency_contact_1 = models.CharField(max_length=30, blank=True)
    emergency_relation_1 = models.CharField(max_length=80, blank=True)
    emergency_contact_2 = models.CharField(max_length=30, blank=True)
    emergency_relation_2 = models.CharField(max_length=80, blank=True)
    marital_status = models.CharField(max_length=20, choices=MaritalStatus.choices, blank=True)
    present_address = models.TextField(blank=True)
    permanent_address = models.TextField(blank=True)

    # Medical
    medical_history = models.TextField(blank=True)

    # Experience summary
    total_experience_years = models.PositiveIntegerField(default=0)
    total_experience_months = models.PositiveIntegerField(default=0)

    # Declaration
    hobbies_description = models.TextField(blank=True)
    expected_salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    declaration_accepted = models.BooleanField(default=False)
    signature_name = models.CharField(max_length=200, blank=True)
    signed_at = models.DateField(null=True, blank=True)

    # Workflow
    status = models.CharField(
        max_length=30,
        choices=ApplicationStatus.choices,
        default=ApplicationStatus.DRAFT,
    )
    department = models.CharField(max_length=120, blank=True)
    position_applied = models.CharField(max_length=120, blank=True)
    review_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_candidates",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.full_name} ({self.cnic})"


class LanguageSkill(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="languages")
    language = models.CharField(max_length=80)
    proficiency = models.CharField(max_length=20, choices=LanguageProficiency.choices)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.language} - {self.proficiency}"


class Education(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="educations")
    institution = models.CharField(max_length=255)
    degree_certificate = models.CharField(max_length=255)
    from_date = models.DateField(null=True, blank=True)
    to_date = models.DateField(null=True, blank=True)
    percentage_cgpa = models.CharField(max_length=50, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.degree_certificate} @ {self.institution}"


class ProfessionalExperience(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="experiences")
    organization = models.CharField(max_length=255)
    position_held = models.CharField(max_length=200)
    from_date = models.DateField(null=True, blank=True)
    to_date = models.DateField(null=True, blank=True)
    reason_of_leaving = models.CharField(max_length=255, blank=True)
    starting_salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    leaving_salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.position_held} @ {self.organization}"


class BloodRelative(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="blood_relatives")
    name = models.CharField(max_length=200)
    pseudo = models.CharField(max_length=100, blank=True)
    employment_status = models.CharField(max_length=20, choices=EmploymentStatus.choices, blank=True)
    designation = models.CharField(max_length=150, blank=True)
    department = models.CharField(max_length=150, blank=True)
    relation = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class IPSReference(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="ips_references")
    name = models.CharField(max_length=200)
    pseudo = models.CharField(max_length=100, blank=True)
    duration = models.CharField(max_length=100, blank=True)
    designation = models.CharField(max_length=150, blank=True)
    department = models.CharField(max_length=150, blank=True)
    relation = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class Hobby(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="hobbies")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class ApplicationStatusHistory(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(max_length=30, choices=ApplicationStatus.choices, blank=True)
    to_status = models.CharField(max_length=30, choices=ApplicationStatus.choices)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="status_changes",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Application status histories"

    def __str__(self):
        return f"{self.candidate_id}: {self.from_status} → {self.to_status}"
