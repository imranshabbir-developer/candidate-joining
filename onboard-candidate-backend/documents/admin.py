from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "candidate", "doc_type", "original_name", "file_size", "created_at")
    list_filter = ("doc_type",)
    search_fields = ("title", "original_name", "candidate__full_name")
