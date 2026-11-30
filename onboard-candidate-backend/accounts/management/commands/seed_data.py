import io
from datetime import date, timedelta
from decimal import Decimal

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image

from accounts.models import Role, User
from candidates.models import (
    ApplicationStatus,
    ApplicationStatusHistory,
    BloodRelative,
    CandidateProfile,
    Education,
    Hobby,
    IPSReference,
    LanguageSkill,
    ProfessionalExperience,
)
from documents.models import Document, DocumentType


class Command(BaseCommand):
    help = "Seed demo users, candidates, and sample documents"

    def handle(self, *args, **options):
        self.stdout.write("Seeding users...")
        users = self._seed_users()
        self.stdout.write("Seeding candidates...")
        self._seed_candidates(users)
        self.stdout.write(self.style.SUCCESS("Seed complete."))

    def _seed_users(self):
        specs = [
            ("admin@ips.pk", "Admin@123", "Ayesha", "Khan", Role.HR_ADMIN, "HR", True, True),
            ("hr@ips.pk", "Hr@12345", "Bilal", "Ahmed", Role.HR_OFFICER, "HR", False, False),
            ("head@ips.pk", "Head@123", "Sana", "Malik", Role.DEPT_HEAD, "Engineering", False, False),
            ("candidate1@example.com", "Cand@123", "Ali", "Raza", Role.CANDIDATE, "", False, False),
            ("candidate2@example.com", "Cand@123", "Fatima", "Noor", Role.CANDIDATE, "", False, False),
            ("candidate3@example.com", "Cand@123", "Hassan", "Iqbal", Role.CANDIDATE, "", False, False),
            # Home-fill demo: invited candidate with empty draft (fills form before joining)
            ("newjoiner@example.com", "Cand@123", "Sara", "Ahmed", Role.CANDIDATE, "Engineering", False, False),
        ]
        users = {}
        for email, password, first, last, role, dept, staff, superuser in specs:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": first,
                    "last_name": last,
                    "role": role,
                    "department": dept,
                    "is_staff": staff,
                    "is_superuser": superuser,
                    "phone": "0300-0000000",
                },
            )
            if created or not user.check_password(password):
                user.set_password(password)
                user.first_name = first
                user.last_name = last
                user.role = role
                user.department = dept
                user.is_staff = staff
                user.is_superuser = superuser
                user.is_active = True
                user.save()
            users[email] = user
            self.stdout.write(f"  user: {email}")
        return users

    def _placeholder_image(self, color, text="IPS"):
        img = Image.new("RGB", (400, 500), color=color)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return ContentFile(buf.getvalue(), name=f"{text}.png")

    def _placeholder_pdf_bytes(self, label):
        # Minimal valid-enough PDF-like bytes for upload testing
        content = f"%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%% {label}\n".encode("utf-8")
        return ContentFile(content, name=f"{label}.pdf")

    def _seed_candidates(self, users):
        admin = users["admin@ips.pk"]
        data = [
            {
                "user": users["candidate1@example.com"],
                "full_name": "Ali Raza",
                "cnic": "35202-1234567-1",
                "gender": "male",
                "father_name": "Muhammad Raza",
                "religion": "Islam",
                "blood_group": "B+",
                "date_of_birth": date(1996, 3, 14),
                "email": "candidate1@example.com",
                "personal_contact": "0301-1112233",
                "emergency_contact_1": "0301-9988776",
                "emergency_relation_1": "Brother",
                "emergency_contact_2": "0321-4455667",
                "emergency_relation_2": "Father",
                "marital_status": "single",
                "present_address": "House 12, Street 4, Gulberg III, Lahore",
                "permanent_address": "Village Kot, Tehsil Kasur, Punjab",
                "medical_history": "No serious illness. Fit for duty.",
                "total_experience_years": 4,
                "total_experience_months": 6,
                "hobbies_description": "Cricket and technical blogging.",
                "expected_salary": Decimal("120000.00"),
                "declaration_accepted": True,
                "signature_name": "Ali Raza",
                "signed_at": date.today(),
                "status": ApplicationStatus.UNDER_REVIEW,
                "department": "Engineering",
                "position_applied": "Software Engineer",
                "submitted_at": timezone.now() - timedelta(days=3),
            },
            {
                "user": users["candidate2@example.com"],
                "full_name": "Fatima Noor",
                "cnic": "35202-7654321-2",
                "gender": "female",
                "father_name": "Imran Noor",
                "religion": "Islam",
                "blood_group": "A+",
                "date_of_birth": date(1998, 7, 21),
                "email": "candidate2@example.com",
                "personal_contact": "0333-2223344",
                "emergency_contact_1": "0333-5556677",
                "emergency_relation_1": "Mother",
                "emergency_contact_2": "",
                "emergency_relation_2": "",
                "marital_status": "married",
                "present_address": "Flat 8, Askari 11, Lahore",
                "permanent_address": "Same as present",
                "medical_history": "None.",
                "total_experience_years": 2,
                "total_experience_months": 3,
                "hobbies_description": "Painting and volunteering.",
                "expected_salary": Decimal("95000.00"),
                "declaration_accepted": True,
                "signature_name": "Fatima Noor",
                "signed_at": date.today(),
                "status": ApplicationStatus.SUBMITTED,
                "department": "HR",
                "position_applied": "HR Coordinator",
                "submitted_at": timezone.now() - timedelta(days=1),
            },
            {
                "user": users["candidate3@example.com"],
                "full_name": "Hassan Iqbal",
                "cnic": "35202-9988776-3",
                "gender": "male",
                "father_name": "Iqbal Hussain",
                "religion": "Islam",
                "blood_group": "O+",
                "date_of_birth": date(1994, 11, 2),
                "email": "candidate3@example.com",
                "personal_contact": "0345-7788990",
                "emergency_contact_1": "0345-1122334",
                "emergency_relation_1": "Wife",
                "emergency_contact_2": "0300-2233445",
                "emergency_relation_2": "Father",
                "marital_status": "married",
                "present_address": "DHA Phase 5, Lahore",
                "permanent_address": "Sargodha, Punjab",
                "medical_history": "Mild seasonal allergies.",
                "total_experience_years": 7,
                "total_experience_months": 0,
                "hobbies_description": "Chess and mentoring juniors.",
                "expected_salary": Decimal("180000.00"),
                "declaration_accepted": True,
                "signature_name": "Hassan Iqbal",
                "signed_at": date.today(),
                "status": ApplicationStatus.DOCUMENTS_VERIFIED,
                "department": "Engineering",
                "position_applied": "Senior QA Engineer",
                "submitted_at": timezone.now() - timedelta(days=7),
            },
        ]

        for item in data:
            user = item["user"]
            defaults = {k: v for k, v in item.items() if k != "user"}
            candidate, created = CandidateProfile.objects.update_or_create(
                cnic=item["cnic"],
                defaults={**defaults, "user": user},
            )
            if not created:
                for k, v in defaults.items():
                    setattr(candidate, k, v)
                candidate.user = user
                candidate.save()

            candidate.languages.all().delete()
            for lang, prof, order in [
                ("English", "excellent", 0),
                ("Urdu", "excellent", 1),
                ("Punjabi", "fair", 2),
            ]:
                LanguageSkill.objects.create(
                    candidate=candidate, language=lang, proficiency=prof, order=order
                )

            candidate.educations.all().delete()
            Education.objects.create(
                candidate=candidate,
                institution="University of Punjab",
                degree_certificate="BS Computer Science",
                from_date=date(2014, 9, 1),
                to_date=date(2018, 6, 30),
                percentage_cgpa="3.45",
                order=0,
            )
            Education.objects.create(
                candidate=candidate,
                institution="Govt. College Lahore",
                degree_certificate="FSc Pre-Engineering",
                from_date=date(2012, 8, 1),
                to_date=date(2014, 6, 30),
                percentage_cgpa="78%",
                order=1,
            )

            candidate.experiences.all().delete()
            ProfessionalExperience.objects.create(
                candidate=candidate,
                organization="TechVista Pvt Ltd",
                position_held="Software Developer",
                from_date=date(2019, 1, 1),
                to_date=date(2022, 6, 30),
                reason_of_leaving="Career growth",
                starting_salary=Decimal("45000"),
                leaving_salary=Decimal("90000"),
                order=0,
            )
            ProfessionalExperience.objects.create(
                candidate=candidate,
                organization="NextGen Solutions",
                position_held="Senior Developer",
                from_date=date(2022, 7, 1),
                to_date=date(2025, 10, 31),
                reason_of_leaving="Joining IPS",
                starting_salary=Decimal("95000"),
                leaving_salary=Decimal("140000"),
                order=1,
            )

            candidate.blood_relatives.all().delete()
            if candidate.full_name.startswith("Ali"):
                BloodRelative.objects.create(
                    candidate=candidate,
                    name="Usman Raza",
                    pseudo="UR-221",
                    employment_status="current",
                    designation="Network Engineer",
                    department="IT",
                    relation="Cousin",
                )

            candidate.ips_references.all().delete()
            IPSReference.objects.create(
                candidate=candidate,
                name="Sana Malik",
                pseudo="SM-101",
                duration="5 years",
                designation="Engineering Manager",
                department="Engineering",
                relation="Professional",
            )

            candidate.hobbies.all().delete()
            Hobby.objects.create(
                candidate=candidate,
                title="Cricket",
                description="Club-level batsman on weekends.",
            )

            if not candidate.status_history.exists():
                ApplicationStatusHistory.objects.create(
                    candidate=candidate,
                    from_status="",
                    to_status=ApplicationStatus.DRAFT,
                    changed_by=admin,
                    notes="Seeded application",
                )
                if candidate.status != ApplicationStatus.DRAFT:
                    ApplicationStatusHistory.objects.create(
                        candidate=candidate,
                        from_status=ApplicationStatus.DRAFT,
                        to_status=candidate.status,
                        changed_by=admin,
                        notes="Seeded status progression",
                    )

            if not candidate.documents.exists():
                Document.objects.create(
                    candidate=candidate,
                    doc_type=DocumentType.PHOTO,
                    title="Passport Photo",
                    file=self._placeholder_image((0, 120, 215), "photo"),
                    uploaded_by=admin,
                )
                Document.objects.create(
                    candidate=candidate,
                    doc_type=DocumentType.CNIC,
                    title="CNIC Copy",
                    file=self._placeholder_pdf_bytes("cnic"),
                    uploaded_by=admin,
                )
                Document.objects.create(
                    candidate=candidate,
                    doc_type=DocumentType.EDUCATION,
                    title="Degree",
                    file=self._placeholder_pdf_bytes("degree"),
                    uploaded_by=admin,
                )
                Document.objects.create(
                    candidate=candidate,
                    doc_type=DocumentType.EXPERIENCE,
                    title="Experience Letter",
                    file=self._placeholder_pdf_bytes("experience"),
                    uploaded_by=admin,
                )
                Document.objects.create(
                    candidate=candidate,
                    doc_type=DocumentType.MEDICAL,
                    title="Medical Fitness",
                    file=self._placeholder_pdf_bytes("medical"),
                    uploaded_by=admin,
                )

            self.stdout.write(f"  candidate: {candidate.full_name} [{candidate.status}]")

        # Empty draft for home self-fill demo (candidate types every field)
        home_user = users["newjoiner@example.com"]
        home_candidate, created = CandidateProfile.objects.get_or_create(
            user=home_user,
            defaults={
                "full_name": "",
                "cnic": "0000000000000",
                "email": home_user.email,
                "status": ApplicationStatus.DRAFT,
            },
        )
        if not created:
            home_candidate.status = ApplicationStatus.DRAFT
            home_candidate.full_name = ""
            home_candidate.cnic = "0000000000000"
            home_candidate.father_name = ""
            home_candidate.department = ""
            home_candidate.position_applied = ""
            home_candidate.present_address = ""
            home_candidate.permanent_address = ""
            home_candidate.medical_history = ""
            home_candidate.declaration_accepted = False
            home_candidate.save()
            home_candidate.languages.all().delete()
            home_candidate.educations.all().delete()
            home_candidate.experiences.all().delete()
            home_candidate.blood_relatives.all().delete()
            home_candidate.ips_references.all().delete()
            home_candidate.hobbies.all().delete()
        if not home_candidate.status_history.exists():
            ApplicationStatusHistory.objects.create(
                candidate=home_candidate,
                from_status="",
                to_status=ApplicationStatus.DRAFT,
                changed_by=admin,
                notes="Invited to fill onboarding form from home before joining",
            )
        self.stdout.write(f"  candidate: {home_candidate.full_name} [{home_candidate.status}] (home-fill)")
