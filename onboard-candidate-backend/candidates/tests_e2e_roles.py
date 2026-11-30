"""
End-to-end role sync: candidate fill → DB → HR Admin / Officer / Dept Head visibility.
"""

from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import Role
from candidates.models import ApplicationStatus, CandidateProfile, Education, LanguageSkill
from documents.models import Document

User = get_user_model()


class RoleSyncE2ETests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="e2e-admin@ips.pk",
            password="Admin@123",
            first_name="Admin",
            last_name="E2E",
            role=Role.HR_ADMIN,
            department="HR",
            is_staff=True,
        )
        self.officer = User.objects.create_user(
            email="e2e-hr@ips.pk",
            password="Hr@12345",
            first_name="Officer",
            last_name="E2E",
            role=Role.HR_OFFICER,
            department="HR",
        )
        self.head = User.objects.create_user(
            email="e2e-head@ips.pk",
            password="Head@123",
            first_name="Head",
            last_name="E2E",
            role=Role.DEPT_HEAD,
            department="Engineering",
        )
        self.other_head = User.objects.create_user(
            email="e2e-head-sales@ips.pk",
            password="Head@123",
            first_name="SalesHead",
            last_name="E2E",
            role=Role.DEPT_HEAD,
            department="Sales",
        )

    def _login(self, email, password):
        res = self.client.post(
            "/api/auth/login/",
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.content)
        token = res.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        return res.data

    def _logout(self):
        self.client.credentials()

    def test_candidate_fill_syncs_across_all_roles(self):
        # 1) HR Admin invites candidate (home-fill)
        self._login("e2e-admin@ips.pk", "Admin@123")
        invite = self.client.post(
            "/api/candidates/invite/",
            {
                "email": "e2e-joiner@example.com",
                "password": "Cand@123",
                "first_name": "Zara",
                "last_name": "Khan",
                "phone": "03001234567",
                "department": "Engineering",
                "position_applied": "QA Engineer",
                "cnic": "",
            },
            format="json",
        )
        self.assertEqual(invite.status_code, status.HTTP_201_CREATED, invite.content)
        candidate_id = invite.data["candidate"]["id"]
        self.assertEqual(invite.data["candidate"]["personal_contact"], "0300-1234567")
        self.assertEqual(invite.data["candidate"]["status"], "draft")

        # Dept head cannot invite
        self._login("e2e-head@ips.pk", "Head@123")
        blocked = self.client.post(
            "/api/candidates/invite/",
            {
                "email": "blocked@example.com",
                "password": "Cand@123",
                "first_name": "No",
                "last_name": "Invite",
            },
            format="json",
        )
        self.assertIn(blocked.status_code, (status.HTTP_403_FORBIDDEN, status.HTTP_401_UNAUTHORIZED))

        # 2) Candidate fills full application from home
        self._login("e2e-joiner@example.com", "Cand@123")
        mine = self.client.get("/api/candidates/my_application/")
        self.assertEqual(mine.status_code, status.HTTP_200_OK, mine.content)
        self.assertEqual(mine.data["id"], candidate_id)

        payload = {
            "full_name": "Zara Khan",
            "cnic": "3520298765432",
            "gender": "female",
            "father_name": "Imran Khan",
            "religion": "Islam",
            "blood_group": "A+",
            "date_of_birth": "1998-05-12",
            "email": "e2e-joiner@example.com",
            "personal_contact": "+92 300 1234567",
            "emergency_contact_1": "03011112222",
            "emergency_relation_1": "Father",
            "emergency_contact_2": "03223334444",
            "emergency_relation_2": "Brother",
            "marital_status": "single",
            "present_address": "House 10, DHA Phase 5, Lahore",
            "permanent_address": "Village X, Kasur",
            "medical_history": "None",
            "department": "Engineering",
            "position_applied": "QA Engineer",
            "total_experience_years": 2,
            "total_experience_months": 6,
            "hobbies_description": "Reading",
            "expected_salary": "90000",
            "declaration_accepted": True,
            "signature_name": "Zara Khan",
            "signed_at": "2026-11-30",
            "languages": [
                {"language": "English", "proficiency": "excellent"},
                {"language": "Urdu", "proficiency": "excellent"},
            ],
            "educations": [
                {
                    "institution": "UET Lahore",
                    "degree_certificate": "BS Software Engineering",
                    "from_date": "2016-09-01",
                    "to_date": "2020-06-30",
                    "percentage_cgpa": "3.6",
                }
            ],
            "experiences": [
                {
                    "organization": "SoftCo",
                    "position_held": "QA Intern",
                    "from_date": "2021-01-01",
                    "to_date": "2022-12-31",
                    "reason_of_leaving": "Growth",
                    "starting_salary": "25000",
                    "leaving_salary": "45000",
                }
            ],
            "blood_relatives": [],
            "ips_references": [
                {
                    "name": "Sana Malik",
                    "pseudo": "",
                    "duration": "2 years",
                    "designation": "Dept Head",
                    "department": "Engineering",
                    "relation": "Professional",
                }
            ],
            "hobbies": [{"title": "Chess", "description": "Tournament player"}],
        }
        save = self.client.patch(f"/api/candidates/{candidate_id}/", payload, format="json")
        self.assertEqual(save.status_code, status.HTTP_200_OK, save.content)
        self.assertEqual(save.data["cnic"], "35202-9876543-2")
        self.assertEqual(save.data["personal_contact"], "0300-1234567")
        self.assertEqual(save.data["emergency_contact_1"], "0301-1112222")
        self.assertEqual(len(save.data["languages"]), 2)
        self.assertEqual(len(save.data["educations"]), 1)
        self.assertEqual(len(save.data["experiences"]), 1)

        # DB truth
        c = CandidateProfile.objects.get(pk=candidate_id)
        self.assertEqual(c.full_name, "Zara Khan")
        self.assertEqual(c.cnic, "35202-9876543-2")
        self.assertEqual(c.personal_contact, "0300-1234567")
        self.assertEqual(c.department, "Engineering")
        self.assertEqual(c.status, ApplicationStatus.DRAFT)
        self.assertEqual(LanguageSkill.objects.filter(candidate=c).count(), 2)
        self.assertEqual(Education.objects.filter(candidate=c).count(), 1)

        # Upload document as candidate
        pdf = SimpleUploadedFile("cnic.pdf", b"%PDF-1.4 e2e", content_type="application/pdf")
        doc = self.client.post(
            "/api/documents/",
            {"candidate": candidate_id, "doc_type": "cnic", "title": "CNIC copy", "file": pdf},
            format="multipart",
        )
        self.assertEqual(doc.status_code, status.HTTP_201_CREATED, doc.content)
        self.assertTrue(Document.objects.filter(candidate_id=candidate_id, doc_type="cnic").exists())

        # Candidate dashboard only sees own record
        dash = self.client.get("/api/dashboard/stats/")
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["totals"]["total_candidates"], 1)
        self.assertEqual(dash.data["totals"]["draft"], 1)

        # Candidate cannot list other candidates broadly as staff would
        listed = self.client.get("/api/candidates/")
        self.assertEqual(listed.status_code, status.HTTP_200_OK)
        self.assertEqual(listed.data["count"], 1)

        # 3) Submit
        submit = self.client.post(
            f"/api/candidates/{candidate_id}/transition/",
            {"status": "submitted", "notes": "Submitted from home"},
            format="json",
        )
        self.assertEqual(submit.status_code, status.HTTP_200_OK, submit.content)
        self.assertEqual(submit.data["status"], "submitted")
        c.refresh_from_db()
        self.assertEqual(c.status, ApplicationStatus.SUBMITTED)
        self.assertIsNotNone(c.submitted_at)

        # Candidate cannot edit after submit
        blocked_edit = self.client.patch(
            f"/api/candidates/{candidate_id}/",
            {"full_name": "Hacked Name"},
            format="json",
        )
        self.assertEqual(blocked_edit.status_code, status.HTTP_400_BAD_REQUEST)

        # 4) HR Officer sees live synced data
        self._login("e2e-hr@ips.pk", "Hr@12345")
        detail = self.client.get(f"/api/candidates/{candidate_id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(detail.data["full_name"], "Zara Khan")
        self.assertEqual(detail.data["cnic"], "35202-9876543-2")
        self.assertEqual(detail.data["personal_contact"], "0300-1234567")
        self.assertEqual(detail.data["present_address"], "House 10, DHA Phase 5, Lahore")
        self.assertEqual(len(detail.data["languages"]), 2)
        self.assertEqual(detail.data["educations"][0]["institution"], "UET Lahore")
        self.assertEqual(detail.data["experiences"][0]["organization"], "SoftCo")
        self.assertGreaterEqual(len(detail.data["documents"]), 1)

        officer_list = self.client.get("/api/candidates/", {"search": "Zara"})
        self.assertEqual(officer_list.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(officer_list.data["count"], 1)

        officer_dash = self.client.get("/api/dashboard/stats/")
        self.assertEqual(officer_dash.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(officer_dash.data["totals"]["submitted"], 1)
        self.assertGreaterEqual(officer_dash.data["totals"]["total_documents"], 1)
        recent_ids = [r["id"] for r in officer_dash.data["recent_candidates"]]
        self.assertIn(candidate_id, recent_ids)

        docs = self.client.get("/api/documents/", {"candidate": candidate_id})
        self.assertEqual(docs.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(docs.data["count"], 1)

        # 5) Engineering Dept Head sees this candidate; Sales head does not
        self._login("e2e-head@ips.pk", "Head@123")
        head_detail = self.client.get(f"/api/candidates/{candidate_id}/")
        self.assertEqual(head_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(head_detail.data["department"], "Engineering")
        head_list = self.client.get("/api/candidates/")
        head_ids = [row["id"] for row in head_list.data["results"]]
        self.assertIn(candidate_id, head_ids)
        head_dash = self.client.get("/api/dashboard/stats/")
        self.assertEqual(head_dash.status_code, status.HTTP_200_OK)
        # Dept-scoped: only Engineering candidates
        for row in head_dash.data["recent_candidates"]:
            self.assertEqual(row["department"], "Engineering")

        self._login("e2e-head-sales@ips.pk", "Head@123")
        sales_detail = self.client.get(f"/api/candidates/{candidate_id}/")
        self.assertEqual(sales_detail.status_code, status.HTTP_404_NOT_FOUND)
        sales_list = self.client.get("/api/candidates/")
        sales_ids = [row["id"] for row in sales_list.data["results"]]
        self.assertNotIn(candidate_id, sales_ids)

        # 6) HR Admin workflow + users access
        self._login("e2e-admin@ips.pk", "Admin@123")
        review = self.client.post(
            f"/api/candidates/{candidate_id}/transition/",
            {"status": "under_review", "notes": "Starting review"},
            format="json",
        )
        self.assertEqual(review.status_code, status.HTTP_200_OK, review.content)
        verified = self.client.post(
            f"/api/candidates/{candidate_id}/transition/",
            {"status": "documents_verified", "notes": "Docs OK"},
            format="json",
        )
        self.assertEqual(verified.status_code, status.HTTP_200_OK, verified.content)
        approved = self.client.post(
            f"/api/candidates/{candidate_id}/transition/",
            {"status": "approved", "notes": "Hire"},
            format="json",
        )
        self.assertEqual(approved.status_code, status.HTTP_200_OK, approved.content)
        c.refresh_from_db()
        self.assertEqual(c.status, ApplicationStatus.APPROVED)
        self.assertEqual(c.reviewed_by_id, self.admin.id)

        users = self.client.get("/api/users/")
        self.assertEqual(users.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(users.data["count"], 5)

        # Officer cannot manage users
        self._login("e2e-hr@ips.pk", "Hr@12345")
        users_blocked = self.client.get("/api/users/")
        self.assertEqual(users_blocked.status_code, status.HTTP_403_FORBIDDEN)

        # Final admin dashboard reflects approved
        self._login("e2e-admin@ips.pk", "Admin@123")
        final_dash = self.client.get("/api/dashboard/stats/")
        self.assertGreaterEqual(final_dash.data["totals"]["approved"], 1)
        final_detail = self.client.get(f"/api/candidates/{candidate_id}/")
        self.assertEqual(final_detail.data["status"], "approved")
        self.assertEqual(final_detail.data["hobbies"][0]["title"], "Chess")
        self.assertEqual(final_detail.data["ips_references"][0]["name"], "Sana Malik")
