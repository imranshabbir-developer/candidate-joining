from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role, User
from candidates.models import ApplicationStatus, CandidateProfile
from documents.models import Document


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        candidates = CandidateProfile.objects.all()
        if user.role == Role.CANDIDATE:
            candidates = candidates.filter(user=user)
        elif user.role == Role.DEPT_HEAD and user.department:
            candidates = candidates.filter(department=user.department)

        status_counts = {
            row["status"]: row["count"]
            for row in candidates.values("status").annotate(count=Count("id"))
        }
        for key, _ in ApplicationStatus.choices:
            status_counts.setdefault(key, 0)

        by_department = list(
            candidates.exclude(department="")
            .values("department")
            .annotate(count=Count("id"))
            .order_by("-count")[:8]
        )

        monthly = list(
            candidates.annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(count=Count("id"))
            .order_by("month")
        )
        monthly_series = [
            {"month": row["month"].strftime("%Y-%m") if row["month"] else None, "count": row["count"]}
            for row in monthly
            if row["month"]
        ]

        docs = Document.objects.filter(candidate__in=candidates)
        doc_by_type = list(
            docs.values("doc_type").annotate(count=Count("id")).order_by("-count")
        )

        recent = candidates.order_by("-updated_at")[:5]
        recent_data = [
            {
                "id": c.id,
                "full_name": c.full_name,
                "status": c.status,
                "status_display": c.get_status_display(),
                "department": c.department,
                "position_applied": c.position_applied,
                "updated_at": c.updated_at,
            }
            for c in recent
        ]

        totals = {
            "total_candidates": candidates.count(),
            "draft": status_counts.get(ApplicationStatus.DRAFT, 0),
            "submitted": status_counts.get(ApplicationStatus.SUBMITTED, 0),
            "under_review": status_counts.get(ApplicationStatus.UNDER_REVIEW, 0),
            "documents_verified": status_counts.get(ApplicationStatus.DOCUMENTS_VERIFIED, 0),
            "approved": status_counts.get(ApplicationStatus.APPROVED, 0),
            "rejected": status_counts.get(ApplicationStatus.REJECTED, 0),
            "total_documents": docs.count(),
            "active_users": User.objects.filter(is_active=True).count() if user.is_hr else 1,
            "pending_review": candidates.filter(
                status__in=[
                    ApplicationStatus.SUBMITTED,
                    ApplicationStatus.UNDER_REVIEW,
                    ApplicationStatus.DOCUMENTS_VERIFIED,
                ]
            ).count(),
        }

        return Response(
            {
                "totals": totals,
                "status_counts": [
                    {"status": k, "label": dict(ApplicationStatus.choices).get(k, k), "count": v}
                    for k, v in status_counts.items()
                ],
                "by_department": by_department,
                "monthly": monthly_series,
                "documents_by_type": doc_by_type,
                "recent_candidates": recent_data,
            }
        )
