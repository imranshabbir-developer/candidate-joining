"""Live E2E against running API (port 8001)."""

from __future__ import annotations

import json
import uuid
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8001/api"
fails: list[str] = []


def req(method: str, path: str, data=None, token=None):
    headers = {}
    body = None
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(BASE + path, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=30) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode()
        try:
            payload = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            payload = {"raw": raw}
        return exc.code, payload


def login(email: str, password: str):
    code, data = req("POST", "/auth/login/", {"email": email, "password": password})
    assert code == 200, (email, code, data)
    return data["access"], data["user"]


def check(name: str, cond: bool, detail="") -> None:
    if cond:
        print("PASS", name)
    else:
        print("FAIL", name, detail)
        fails.append(name)


def main() -> None:
    digits = "".join(ch for ch in uuid.uuid4().hex if ch.isdigit())
    while len(digits) < 8:
        digits += "0"
    cnic = f"35202{digits[:7]}1"[:13]
    email = f"live-e2e-{uuid.uuid4().hex[:8]}@example.com"

    admin_tok, _ = login("admin@ips.pk", "Admin@123")
    code, inv = req(
        "POST",
        "/candidates/invite/",
        {
            "email": email,
            "password": "Cand@123",
            "first_name": "Live",
            "last_name": "Tester",
            "phone": "03009998887",
            "department": "Engineering",
            "position_applied": "Developer",
            "cnic": cnic,
        },
        token=admin_tok,
    )
    check("admin invite", code == 201, (code, inv))
    cid = inv["candidate"]["id"]
    check(
        "invite phone formatted",
        inv["candidate"]["personal_contact"] == "0300-9998887",
        inv["candidate"].get("personal_contact"),
    )

    ctok, _ = login(email, "Cand@123")
    payload = {
        "full_name": "Live Tester",
        "cnic": cnic,
        "gender": "male",
        "father_name": "Ali Tester",
        "religion": "Islam",
        "blood_group": "B+",
        "date_of_birth": "1995-01-01",
        "email": email,
        "personal_contact": "03009998887",
        "emergency_contact_1": "03112223333",
        "emergency_relation_1": "Father",
        "emergency_contact_2": "",
        "emergency_relation_2": "",
        "marital_status": "single",
        "present_address": "Lahore",
        "permanent_address": "Kasur",
        "medical_history": "None",
        "department": "Engineering",
        "position_applied": "Developer",
        "total_experience_years": 1,
        "total_experience_months": 0,
        "hobbies_description": "Cricket",
        "expected_salary": "80000",
        "declaration_accepted": True,
        "signature_name": "Live Tester",
        "signed_at": "2026-11-30",
        "languages": [
            {"language": "English", "proficiency": "excellent"},
            {"language": "Urdu", "proficiency": "excellent"},
        ],
        "educations": [
            {
                "institution": "PU",
                "degree_certificate": "BS CS",
                "from_date": "2014-01-01",
                "to_date": "2018-01-01",
                "percentage_cgpa": "3.2",
            }
        ],
        "experiences": [
            {
                "organization": "ABC",
                "position_held": "Dev",
                "from_date": "2019-01-01",
                "to_date": "2020-01-01",
                "reason_of_leaving": "Move",
                "starting_salary": "30000",
                "leaving_salary": "40000",
            }
        ],
        "blood_relatives": [],
        "ips_references": [],
        "hobbies": [{"title": "Cricket", "description": "Club"}],
    }
    code, saved = req("PATCH", f"/candidates/{cid}/", payload, token=ctok)
    check("candidate save", code == 200, (code, saved))
    expected_cnic = f"{cnic[:5]}-{cnic[5:12]}-{cnic[12]}"
    check("cnic stored formatted", saved.get("cnic") == expected_cnic, saved.get("cnic"))
    check("languages synced", len(saved.get("languages", [])) == 2, saved.get("languages"))
    check("education synced", len(saved.get("educations", [])) == 1, saved.get("educations"))

    code, sub = req(
        "POST",
        f"/candidates/{cid}/transition/",
        {"status": "submitted", "notes": "live e2e"},
        token=ctok,
    )
    check("candidate submit", code == 200 and sub.get("status") == "submitted", (code, sub))

    otok, _ = login("hr@ips.pk", "Hr@12345")
    code, detail = req("GET", f"/candidates/{cid}/", token=otok)
    check(
        "officer sees candidate",
        code == 200 and detail.get("full_name") == "Live Tester",
        (code, detail.get("full_name")),
    )
    check(
        "officer sees nested edu",
        bool(detail.get("educations")) and detail["educations"][0]["institution"] == "PU",
        detail.get("educations"),
    )
    code, dash = req("GET", "/dashboard/stats/", token=otok)
    check("officer dashboard", code == 200 and dash["totals"]["total_candidates"] >= 1, dash.get("totals"))
    code, users = req("GET", "/users/", token=otok)
    check("officer users forbidden", code == 403, code)

    htok, _ = login("head@ips.pk", "Head@123")
    code, detail = req("GET", f"/candidates/{cid}/", token=htok)
    check("eng head sees candidate", code == 200, code)
    code, dash = req("GET", "/dashboard/stats/", token=htok)
    check("eng head dashboard scoped", code == 200, code)

    code, users = req("GET", "/users/", token=ctok)
    check("candidate users forbidden", code == 403, code)

    code, review = req(
        "POST",
        f"/candidates/{cid}/transition/",
        {"status": "under_review"},
        token=admin_tok,
    )
    check("admin under_review", code == 200, (code, review))

    print("---")
    print("FAILS", len(fails), fails)
    raise SystemExit(1 if fails else 0)


if __name__ == "__main__":
    main()
