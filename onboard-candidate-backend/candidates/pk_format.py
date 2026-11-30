"""Pakistan CNIC / mobile normalization shared by serializers and invite."""

from __future__ import annotations

import re

CNIC_PATTERN = re.compile(r"^\d{5}-\d{7}-\d$")
MOBILE_PATTERN = re.compile(r"^03\d{2}-\d{7}$")


def digits_only(value: str) -> str:
    return re.sub(r"\D", "", value or "")


def is_placeholder_cnic(value: str | None) -> bool:
    if not value:
        return True
    if value.upper().startswith("TMP"):
        return True
    d = digits_only(value)
    return not d or set(d) == {"0"}


def normalize_cnic(value: str | None) -> str:
    """Return XXXXX-XXXXXXX-X when 13 digits present; keep TMP / partial otherwise."""
    raw = (value or "").strip()
    if not raw:
        return ""
    if raw.upper().startswith("TMP"):
        return raw[:15]
    d = digits_only(raw)[:13]
    if len(d) == 13:
        return f"{d[:5]}-{d[5:12]}-{d[12]}"
    if not d:
        return raw[:15]
    # Progressive formatting for incomplete drafts
    if len(d) <= 5:
        return d
    if len(d) <= 12:
        return f"{d[:5]}-{d[5:]}"
    return f"{d[:5]}-{d[5:12]}-{d[12:]}"


def is_valid_cnic(value: str | None) -> bool:
    if is_placeholder_cnic(value):
        return False
    return bool(CNIC_PATTERN.match(normalize_cnic(value)))


def normalize_pk_mobile(value: str | None) -> str:
    """Canonical local form 03XX-XXXXXXX; accepts +92 / 92 / 3XX inputs."""
    raw = (value or "").strip()
    if not raw:
        return ""
    d = digits_only(raw)
    if d.startswith("92") and len(d) >= 12:
        d = "0" + d[2:]
    if d.startswith("3") and len(d) <= 10:
        d = "0" + d
    d = d[:11]
    if len(d) == 11:
        return f"{d[:4]}-{d[4:]}"
    if len(d) <= 4:
        return d
    return f"{d[:4]}-{d[4:]}"


def is_valid_pk_mobile(value: str | None) -> bool:
    if not value or not digits_only(value):
        return False
    return bool(MOBILE_PATTERN.match(normalize_pk_mobile(value)))
