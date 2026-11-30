from rest_framework.permissions import BasePermission, SAFE_METHODS

from .models import Role


class IsHRAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == Role.HR_ADMIN)


class IsHRStaff(BasePermission):
    """HR Admin or HR Officer."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_hr)


class IsHRStaffOrDeptHead(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in {Role.HR_ADMIN, Role.HR_OFFICER, Role.DEPT_HEAD}
        )


class IsHRStaffOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.is_hr
