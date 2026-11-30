from django.contrib import admin

from .models import (
    ApplicationStatusHistory,
    BloodRelative,
    CandidateProfile,
    Education,
    Hobby,
    IPSReference,
    LanguageSkill,
    ProfessionalExperience,
)


class LanguageInline(admin.TabularInline):
    model = LanguageSkill
    extra = 0


class EducationInline(admin.TabularInline):
    model = Education
    extra = 0


class ExperienceInline(admin.TabularInline):
    model = ProfessionalExperience
    extra = 0


@admin.register(CandidateProfile)
class CandidateProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "cnic", "email", "status", "department", "position_applied", "updated_at")
    list_filter = ("status", "department", "gender")
    search_fields = ("full_name", "cnic", "email")
    inlines = [LanguageInline, EducationInline, ExperienceInline]


@admin.register(ApplicationStatusHistory)
class ApplicationStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("candidate", "from_status", "to_status", "changed_by", "created_at")
    list_filter = ("to_status",)


admin.site.register(BloodRelative)
admin.site.register(IPSReference)
admin.site.register(Hobby)
