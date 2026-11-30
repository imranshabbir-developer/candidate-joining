export type Role = 'hr_admin' | 'hr_officer' | 'dept_head' | 'candidate'

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'documents_verified'
  | 'approved'
  | 'rejected'

export type DocumentType =
  | 'photo'
  | 'cnic'
  | 'education'
  | 'experience'
  | 'certificate'
  | 'medical'
  | 'other'

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: Role
  role_display: string
  department: string
  phone: string
  is_active: boolean
  created_at: string
}

export interface DemoCredential {
  role: Role
  role_display: string
  email: string
  password: string
  label: string
}

export interface LanguageSkill {
  id?: number
  language: string
  proficiency: string
  order?: number
}

export interface Education {
  id?: number
  institution: string
  degree_certificate: string
  from_date?: string | null
  to_date?: string | null
  percentage_cgpa?: string
  order?: number
}

export interface Experience {
  id?: number
  organization: string
  position_held: string
  from_date?: string | null
  to_date?: string | null
  reason_of_leaving?: string
  starting_salary?: string | number | null
  leaving_salary?: string | number | null
  order?: number
}

export interface BloodRelative {
  id?: number
  name: string
  pseudo?: string
  employment_status?: string
  designation?: string
  department?: string
  relation?: string
}

export interface IpsReference {
  id?: number
  name: string
  pseudo?: string
  duration?: string
  designation?: string
  department?: string
  relation?: string
}

export interface Hobby {
  id?: number
  title: string
  description?: string
}

export interface DocumentItem {
  id: number
  candidate: number
  doc_type: DocumentType
  doc_type_display: string
  title: string
  file: string
  file_url: string
  original_name: string
  file_size: number
  uploaded_by: number | null
  uploaded_by_name: string | null
  notes: string
  created_at: string
}

export interface StatusHistory {
  id: number
  from_status: string
  from_status_display: string
  to_status: string
  to_status_display: string
  changed_by: number | null
  changed_by_name: string | null
  notes: string
  created_at: string
}

export interface CandidateListItem {
  id: number
  full_name: string
  cnic: string
  email: string
  personal_contact: string
  gender: string
  department: string
  position_applied: string
  status: ApplicationStatus
  status_display: string
  expected_salary: string | null
  documents_count: number
  submitted_at: string | null
  created_at: string
  updated_at: string
}

export interface CandidateDetail extends Omit<CandidateListItem, 'documents_count'> {
  user: number | null
  father_name: string
  religion: string
  blood_group: string
  date_of_birth: string | null
  emergency_contact_1: string
  emergency_relation_1: string
  emergency_contact_2: string
  emergency_relation_2: string
  marital_status: string
  present_address: string
  permanent_address: string
  medical_history: string
  total_experience_years: number
  total_experience_months: number
  hobbies_description: string
  declaration_accepted: boolean
  signature_name: string
  signed_at: string | null
  review_notes: string
  reviewed_by: number | null
  reviewed_by_name: string | null
  reviewed_at: string | null
  languages: LanguageSkill[]
  educations: Education[]
  experiences: Experience[]
  blood_relatives: BloodRelative[]
  ips_references: IpsReference[]
  hobbies: Hobby[]
  documents: DocumentItem[]
  status_history: StatusHistory[]
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface DashboardStats {
  totals: {
    total_candidates: number
    draft: number
    submitted: number
    under_review: number
    documents_verified: number
    approved: number
    rejected: number
    total_documents: number
    active_users: number
    pending_review: number
  }
  status_counts: { status: string; label: string; count: number }[]
  by_department: { department: string; count: number }[]
  monthly: { month: string; count: number }[]
  documents_by_type: { doc_type: string; count: number }[]
  recent_candidates: {
    id: number
    full_name: string
    status: ApplicationStatus
    status_display: string
    department: string
    position_applied: string
    updated_at: string
  }[]
}
