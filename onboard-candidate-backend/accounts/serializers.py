from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from candidates.pk_format import normalize_pk_mobile

from .models import Role

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "role",
            "role_display",
            "department",
            "phone",
            "is_active",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "password",
            "first_name",
            "last_name",
            "role",
            "department",
            "phone",
            "is_active",
        )

    def validate_role(self, value):
        request = self.context.get("request")
        if request and not request.user.is_hr_admin and value == Role.HR_ADMIN:
            raise serializers.ValidationError("Only HR Admin can create HR Admin users.")
        return value

    def validate_phone(self, value):
        return normalize_pk_mobile(value)

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class UserUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = (
            "email",
            "password",
            "first_name",
            "last_name",
            "role",
            "department",
            "phone",
            "is_active",
        )

    def validate_phone(self, value):
        return normalize_pk_mobile(value)

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class DemoCredentialSerializer(serializers.Serializer):
    role = serializers.CharField()
    role_display = serializers.CharField()
    email = serializers.EmailField()
    password = serializers.CharField()
    label = serializers.CharField()
