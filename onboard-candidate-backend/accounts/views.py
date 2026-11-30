from django.contrib.auth import get_user_model
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Role
from .permissions import IsHRAdmin
from .serializers import (
    CustomTokenObtainPairSerializer,
    UserCreateSerializer,
    UserSerializer,
    UserUpdateSerializer,
)

User = get_user_model()

DEMO_CREDENTIALS = [
    {
        "role": Role.HR_ADMIN,
        "role_display": "HR Admin",
        "email": "admin@ips.pk",
        "password": "Admin@123",
        "label": "HR Admin",
    },
    {
        "role": Role.HR_OFFICER,
        "role_display": "HR Officer",
        "email": "hr@ips.pk",
        "password": "Hr@12345",
        "label": "HR Officer",
    },
    {
        "role": Role.DEPT_HEAD,
        "role_display": "Department Head",
        "email": "head@ips.pk",
        "password": "Head@123",
        "label": "Dept Head",
    },
    {
        "role": Role.CANDIDATE,
        "role_display": "Candidate",
        "email": "newjoiner@example.com",
        "password": "Cand@123",
        "label": "Candidate",
    },
]


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    filterset_fields = ["role", "is_active", "department"]
    search_fields = ["email", "first_name", "last_name", "department"]
    ordering_fields = ["email", "created_at", "role"]

    def get_permissions(self):
        if self.action in ("me",):
            return [IsAuthenticated()]
        # Users directory is HR Admin only (matches frontend nav)
        return [IsHRAdmin()]

    def get_serializer_class(self):
        if self.action == "create":
            return UserCreateSerializer
        if self.action in ("update", "partial_update"):
            return UserUpdateSerializer
        return UserSerializer

    @action(detail=False, methods=["get"])
    def me(self, request):
        return Response(UserSerializer(request.user).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def demo_credentials(request):
    """Return demo login helpers for the floating role bar (local/dev UX)."""
    existing = []
    for item in DEMO_CREDENTIALS:
        if User.objects.filter(email=item["email"], is_active=True).exists():
            existing.append(item)
    return Response(existing)
