import os
import uuid

from django.conf import settings
from django.db import models

from candidates.models import CandidateProfile


class DocumentType(models.TextChoices):
    PHOTO = "photo", "Photograph"
    CNIC = "cnic", "CNIC"
    EDUCATION = "education", "Educational Document"
    EXPERIENCE = "experience", "Experience Letter"
    CERTIFICATE = "certificate", "Certificate"
    MEDICAL = "medical", "Medical Fitness Certificate"
    OTHER = "other", "Other"


def upload_to(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    safe_name = f"{uuid.uuid4().hex}{ext}"
    return f"uploads/{instance.candidate_id}/{instance.doc_type}/{safe_name}"


class Document(models.Model):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="documents")
    doc_type = models.CharField(max_length=30, choices=DocumentType.choices)
    title = models.CharField(max_length=255, blank=True)
    file = models.FileField(upload_to=upload_to)
    original_name = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_documents",
    )
    notes = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_doc_type_display()} - {self.original_name or self.title}"

    def save(self, *args, **kwargs):
        if self.file and not self.original_name:
            self.original_name = os.path.basename(self.file.name)
        if self.file and hasattr(self.file, "size"):
            self.file_size = self.file.size
        if not self.title:
            self.title = self.original_name or self.get_doc_type_display()
        super().save(*args, **kwargs)
