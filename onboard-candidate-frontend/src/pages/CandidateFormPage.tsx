import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import {
  formatCnicInput,
  formatPkMobileInput,
  isPlaceholderCnic,
  isValidCnic,
} from '@/lib/pkFormat'
import type { CandidateDetail } from '@/types'

const REQUIRED_DOC_TYPES = [
  { value: 'photo', label: 'Photograph' },
  { value: 'cnic', label: 'CNIC copy' },
  { value: 'education', label: 'Educational document' },
  { value: 'experience', label: 'Experience letter' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'medical', label: 'Medical fitness certificate' },
] as const

const SECTIONS = [
  { id: 'personal', label: '1. Personal Information' },
  { id: 'languages', label: '2. Languages' },
  { id: 'medical', label: '3. Medical History' },
  { id: 'education', label: '4. Academic Qualification' },
  { id: 'experience', label: '5. Professional Experience' },
  { id: 'relatives', label: '6. Blood Relatives at IPS' },
  { id: 'references', label: '7. IPS References' },
  { id: 'hobbies', label: '8. Hobbies / Extra Curriculars' },
  { id: 'documents', label: '9. Documents' },
  { id: 'declaration', label: '10. Declaration' },
]

type FormState = {
  full_name: string
  cnic: string
  gender: string
  father_name: string
  religion: string
  blood_group: string
  date_of_birth: string
  email: string
  personal_contact: string
  emergency_contact_1: string
  emergency_relation_1: string
  emergency_contact_2: string
  emergency_relation_2: string
  marital_status: string
  present_address: string
  permanent_address: string
  medical_history: string
  department: string
  position_applied: string
  total_experience_years: number
  total_experience_months: number
  hobbies_description: string
  expected_salary: string
  declaration_accepted: boolean
  signature_name: string
  signed_at: string
  languages: { language: string; proficiency: string }[]
  educations: {
    institution: string
    degree_certificate: string
    from_date: string
    to_date: string
    percentage_cgpa: string
  }[]
  experiences: {
    organization: string
    position_held: string
    from_date: string
    to_date: string
    reason_of_leaving: string
    starting_salary: string
    leaving_salary: string
  }[]
  blood_relatives: {
    name: string
    pseudo: string
    employment_status: string
    designation: string
    department: string
    relation: string
  }[]
  ips_references: {
    name: string
    pseudo: string
    duration: string
    designation: string
    department: string
    relation: string
  }[]
  hobbies: { title: string; description: string }[]
}

const emptyForm = (): FormState => ({
  full_name: '',
  cnic: '',
  gender: 'male',
  father_name: '',
  religion: '',
  blood_group: '',
  date_of_birth: '',
  email: '',
  personal_contact: '',
  emergency_contact_1: '',
  emergency_relation_1: '',
  emergency_contact_2: '',
  emergency_relation_2: '',
  marital_status: 'single',
  present_address: '',
  permanent_address: '',
  medical_history: '',
  department: '',
  position_applied: '',
  total_experience_years: 0,
  total_experience_months: 0,
  hobbies_description: '',
  expected_salary: '',
  declaration_accepted: false,
  signature_name: '',
  signed_at: '',
  languages: [
    { language: 'English', proficiency: '' },
    { language: 'Urdu', proficiency: '' },
    { language: 'Punjabi', proficiency: '' },
    { language: 'Other', proficiency: '' },
  ],
  educations: [
    { institution: '', degree_certificate: '', from_date: '', to_date: '', percentage_cgpa: '' },
    { institution: '', degree_certificate: '', from_date: '', to_date: '', percentage_cgpa: '' },
  ],
  experiences: [
    {
      organization: '',
      position_held: '',
      from_date: '',
      to_date: '',
      reason_of_leaving: '',
      starting_salary: '',
      leaving_salary: '',
    },
  ],
  blood_relatives: [
    { name: '', pseudo: '', employment_status: 'current', designation: '', department: '', relation: '' },
  ],
  ips_references: [
    { name: '', pseudo: '', duration: '', designation: '', department: '', relation: '' },
  ],
  hobbies: [
    { title: '', description: '' },
    { title: '', description: '' },
  ],
})

function cleanCnic(value?: string | null) {
  if (isPlaceholderCnic(value)) return ''
  return formatCnicInput(value || '')
}

function fromCandidate(c: CandidateDetail): FormState {
  return {
    full_name: c.full_name || '',
    cnic: cleanCnic(c.cnic),
    gender: c.gender || 'male',
    father_name: c.father_name || '',
    religion: c.religion || '',
    blood_group: c.blood_group || '',
    date_of_birth: c.date_of_birth || '',
    email: c.email || '',
    personal_contact: c.personal_contact ? formatPkMobileInput(c.personal_contact) : '',
    emergency_contact_1: c.emergency_contact_1 ? formatPkMobileInput(c.emergency_contact_1) : '',
    emergency_relation_1: c.emergency_relation_1 || '',
    emergency_contact_2: c.emergency_contact_2 ? formatPkMobileInput(c.emergency_contact_2) : '',
    emergency_relation_2: c.emergency_relation_2 || '',
    marital_status: c.marital_status || 'single',
    present_address: c.present_address || '',
    permanent_address: c.permanent_address || '',
    medical_history: c.medical_history || '',
    department: c.department || '',
    position_applied: c.position_applied || '',
    total_experience_years: c.total_experience_years || 0,
    total_experience_months: c.total_experience_months || 0,
    hobbies_description: c.hobbies_description || '',
    expected_salary: c.expected_salary?.toString() || '',
    declaration_accepted: c.declaration_accepted,
    signature_name: c.signature_name || '',
    signed_at: c.signed_at || '',
    languages: (() => {
      const mapped = c.languages.map((l) => ({ language: l.language, proficiency: l.proficiency }))
      if (!mapped.length) return emptyForm().languages
      const known = new Set(mapped.map((l) => l.language.toLowerCase()))
      if (!known.has('other')) mapped.push({ language: 'Other', proficiency: '' })
      return mapped
    })(),
    educations: c.educations.length
      ? c.educations.map((e) => ({
          institution: e.institution,
          degree_certificate: e.degree_certificate,
          from_date: e.from_date || '',
          to_date: e.to_date || '',
          percentage_cgpa: e.percentage_cgpa || '',
        }))
      : emptyForm().educations,
    experiences: c.experiences.length
      ? c.experiences.map((e) => ({
          organization: e.organization,
          position_held: e.position_held,
          from_date: e.from_date || '',
          to_date: e.to_date || '',
          reason_of_leaving: e.reason_of_leaving || '',
          starting_salary: e.starting_salary?.toString() || '',
          leaving_salary: e.leaving_salary?.toString() || '',
        }))
      : emptyForm().experiences,
    blood_relatives: c.blood_relatives.length
      ? c.blood_relatives.map((r) => ({
          name: r.name,
          pseudo: r.pseudo || '',
          employment_status: r.employment_status || 'current',
          designation: r.designation || '',
          department: r.department || '',
          relation: r.relation || '',
        }))
      : emptyForm().blood_relatives,
    ips_references: c.ips_references.length
      ? c.ips_references.map((r) => ({
          name: r.name,
          pseudo: r.pseudo || '',
          duration: r.duration || '',
          designation: r.designation || '',
          department: r.department || '',
          relation: r.relation || '',
        }))
      : emptyForm().ips_references,
    hobbies: c.hobbies.length
      ? c.hobbies.map((h) => ({ title: h.title, description: h.description || '' }))
      : emptyForm().hobbies,
  }
}

export function CandidateFormPage({ mode = 'hr' }: { mode?: 'hr' | 'candidate' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { user } = useAuth()
  const [form, setForm] = useState<FormState>(() => {
    const base = emptyForm()
    if (mode === 'candidate' && user) {
      base.email = user.email || ''
      base.full_name = user.full_name || `${user.first_name} ${user.last_name}`.trim()
      base.personal_contact = user.phone ? formatPkMobileInput(user.phone) : ''
      base.department = user.department || ''
      base.signature_name = user.full_name || ''
    }
    return base
  })
  const [savedId, setSavedId] = useState<number | null>(null)
  const [docType, setDocType] = useState('photo')
  const [docFile, setDocFile] = useState<File | null>(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: mode === 'candidate' ? ['my-application'] : ['candidate', id],
    queryFn: async () => {
      if (mode === 'candidate') {
        try {
          const { data } = await api.get<CandidateDetail>('/candidates/my_application/')
          return data
        } catch {
          // No application yet — blank form for data entry
          return null
        }
      }
      if (!id || id === 'new') return null
      const { data } = await api.get<CandidateDetail>(`/candidates/${id}/`)
      return data
    },
    retry: false,
  })

  const locked = mode === 'candidate' && Boolean(existing && existing.status !== 'draft')

  useEffect(() => {
    if (existing) {
      setForm(fromCandidate(existing))
      setSavedId(existing.id)
    }
  }, [existing])

  const candidateId = savedId || existing?.id || null

  const { data: documents = [], refetch: refetchDocs } = useQuery({
    queryKey: ['candidate-form-docs', candidateId],
    queryFn: async () => {
      const { data } = await api.get<{
        results: { id: number; doc_type: string; title: string; file_url: string }[]
      }>('/documents/', { params: { candidate: candidateId } })
      return data.results || []
    },
    enabled: Boolean(candidateId),
  })

  const saveMutation = useMutation({
    mutationFn: async (submitAfter: boolean) => {
      if (!form.full_name.trim() || !form.email.trim()) {
        throw new Error('Name and Email are required.')
      }
      if (submitAfter && !isValidCnic(form.cnic)) {
        throw new Error('CNIC must be XXXXX-XXXXXXX-X (13 digits), e.g. 35202-1234567-1.')
      }
      // Keep DB placeholder on draft if user has not entered a CNIC yet
      const cnicForSave = form.cnic.trim()
        ? formatCnicInput(form.cnic)
        : existing?.cnic && isPlaceholderCnic(existing.cnic)
          ? existing.cnic
          : form.cnic.trim()
      if (!cnicForSave) {
        throw new Error('CNIC is required (format XXXXX-XXXXXXX-X).')
      }
      const payload = {
        ...form,
        cnic: cnicForSave,
        personal_contact: form.personal_contact ? formatPkMobileInput(form.personal_contact) : '',
        emergency_contact_1: form.emergency_contact_1
          ? formatPkMobileInput(form.emergency_contact_1)
          : '',
        emergency_contact_2: form.emergency_contact_2
          ? formatPkMobileInput(form.emergency_contact_2)
          : '',
        expected_salary: form.expected_salary || null,
        date_of_birth: form.date_of_birth || null,
        signed_at: form.signed_at || null,
        languages: form.languages.filter((l) => l.language.trim() && l.proficiency),
        educations: form.educations.filter((e) => e.institution.trim() || e.degree_certificate.trim()),
        experiences: form.experiences
          .filter((e) => e.organization.trim() || e.position_held.trim())
          .map((e) => ({
            ...e,
            starting_salary: e.starting_salary || null,
            leaving_salary: e.leaving_salary || null,
          })),
        hobbies: form.hobbies.filter((h) => h.title.trim()),
        blood_relatives: form.blood_relatives.filter((r) => r.name.trim()),
        ips_references: form.ips_references.filter((r) => r.name.trim()),
      }
      const currentId = savedId || existing?.id
      let nextId = currentId
      if (currentId) {
        await api.patch(`/candidates/${currentId}/`, payload)
      } else {
        const { data } = await api.post('/candidates/', payload)
        nextId = data.id
      }
      if (submitAfter && nextId) {
        await api.post(`/candidates/${nextId}/transition/`, {
          status: 'submitted',
          notes: mode === 'candidate' ? 'Submitted by candidate from home' : 'Submitted by HR',
        })
      }
      return nextId as number
    },
    onSuccess: (nextId, submitAfter) => {
      setSavedId(nextId)
      toast.success(
        submitAfter
          ? mode === 'candidate'
            ? 'Submitted — HR can now review your live application'
            : 'Application submitted'
          : 'Draft saved to database',
      )
      qc.invalidateQueries({ queryKey: ['candidates'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
      qc.invalidateQueries({ queryKey: ['my-application'] })
      qc.invalidateQueries({ queryKey: ['candidate', String(nextId)] })
      if (submitAfter) {
        if (mode === 'candidate') navigate('/my-application')
        else navigate(`/candidates/${nextId}`)
      }
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save application. Check required fields (Name, CNIC, Email).'
      toast.error(msg)
    },
  })

  async function uploadDocument() {
    if (!candidateId) {
      toast.error('Save the draft first so documents can be attached.')
      return
    }
    if (!docFile) {
      toast.error('Choose a file to upload.')
      return
    }
    setUploadingDoc(true)
    try {
      const body = new FormData()
      body.append('candidate', String(candidateId))
      body.append('doc_type', docType)
      body.append('title', docFile.name)
      body.append('file', docFile)
      await api.post('/documents/', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Document uploaded')
      setDocFile(null)
      refetchDocs()
      qc.invalidateQueries({ queryKey: ['documents'] })
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingDoc(false)
    }
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  if (loadingExisting) {
    return <div className="text-sm text-[#605e5c]">Loading application form…</div>
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">IPS Job Application Form</h1>
          <p className="text-sm text-[#605e5c]">
            Fill every section below — same fields as the paper form. Data is saved to the live HR database.
          </p>
        </div>
        {mode === 'hr' && (
          <Button asChild variant="outline">
            <Link to="/candidates">Cancel</Link>
          </Button>
        )}
      </div>

      {locked ? (
        <div className="rounded-[8px] border border-[#fde7e9] bg-[#fde7e9]/60 px-4 py-3 text-sm text-[#a4262c]">
          This application is already <strong>{existing?.status_display || existing?.status}</strong> and locked for
          editing. To enter a new application from home, log out and sign in as{' '}
          <strong>newjoiner@example.com</strong> / <strong>Cand@123</strong> (Candidate demo chip on login).
        </div>
      ) : (
        <div className="rounded-[8px] border border-[#c7e0f4] bg-white px-4 py-3 text-sm text-[#004578]">
          Type into the boxes below. Dropdowns open for Gender / Marital Status / Languages. Text areas are for
          addresses and medical history. Check the declaration box before Submit.
        </div>
      )}

      <fieldset disabled={locked} className="min-w-0 space-y-4 border-0 p-0">
      <div className="flex flex-wrap gap-2 rounded-[8px] border border-[#e1dfdd] bg-white p-3">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-[6px] border border-[#e1dfdd] px-2.5 py-1 text-xs font-semibold text-[#323130] hover:border-[#0078d4] hover:bg-[#deecf9] hover:text-[#004578]"
          >
            {s.label}
          </a>
        ))}
      </div>

      {/* 1. PERSONAL INFORMATION */}
      <Section id="personal" title="PERSONAL INFORMATION">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name (As per CNIC)" required>
            <Input value={form.full_name} onChange={(e) => update('full_name', e.target.value)} />
          </Field>
          <Field label="CNIC" required>
            <Input
              value={form.cnic}
              onChange={(e) => update('cnic', formatCnicInput(e.target.value))}
              placeholder="35202-1234567-1"
              inputMode="numeric"
              maxLength={15}
              autoComplete="off"
            />
          </Field>
          <Field label="Gender">
            <Select value={form.gender || 'male'} onValueChange={(v) => update('gender', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Father’s Name">
            <Input value={form.father_name} onChange={(e) => update('father_name', e.target.value)} />
          </Field>
          <Field label="Religion">
            <Input value={form.religion} onChange={(e) => update('religion', e.target.value)} />
          </Field>
          <Field label="Blood Group">
            <Input value={form.blood_group} onChange={(e) => update('blood_group', e.target.value)} placeholder="e.g. B+" />
          </Field>
          <Field label="Date of Birth">
            <Input type="date" value={form.date_of_birth} onChange={(e) => update('date_of_birth', e.target.value)} />
          </Field>
          <Field label="Email Address" required>
            <Input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </Field>
          <Field label="Personal Contact">
            <Input
              value={form.personal_contact}
              onChange={(e) => update('personal_contact', formatPkMobileInput(e.target.value))}
              placeholder="0300-1234567"
              inputMode="tel"
              maxLength={12}
              autoComplete="tel"
            />
          </Field>
          <Field label="Marital Status">
            <Select value={form.marital_status || 'single'} onValueChange={(v) => update('marital_status', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="single">Single</SelectItem>
                <SelectItem value="married">Married</SelectItem>
                <SelectItem value="divorced">Divorced</SelectItem>
                <SelectItem value="widowed">Widowed</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Emergency Contact #1">
            <Input
              value={form.emergency_contact_1}
              onChange={(e) => update('emergency_contact_1', formatPkMobileInput(e.target.value))}
              placeholder="0300-1234567"
              inputMode="tel"
              maxLength={12}
            />
          </Field>
          <Field label="Relation (Emergency #1)">
            <Input
              value={form.emergency_relation_1}
              onChange={(e) => update('emergency_relation_1', e.target.value)}
            />
          </Field>
          <Field label="Emergency Contact #2">
            <Input
              value={form.emergency_contact_2}
              onChange={(e) => update('emergency_contact_2', formatPkMobileInput(e.target.value))}
              placeholder="0300-1234567"
              inputMode="tel"
              maxLength={12}
            />
          </Field>
          <Field label="Relation (Emergency #2)">
            <Input
              value={form.emergency_relation_2}
              onChange={(e) => update('emergency_relation_2', e.target.value)}
            />
          </Field>
          <Field label="Department (joining)">
            <Input value={form.department} onChange={(e) => update('department', e.target.value)} />
          </Field>
          <Field label="Position Applied">
            <Input value={form.position_applied} onChange={(e) => update('position_applied', e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Present Address">
              <Textarea
                rows={3}
                value={form.present_address}
                onChange={(e) => update('present_address', e.target.value)}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Permanent Address">
              <Textarea
                rows={3}
                value={form.permanent_address}
                onChange={(e) => update('permanent_address', e.target.value)}
              />
            </Field>
          </div>
        </div>
      </Section>

      {/* 2. LANGUAGES */}
      <Section id="languages" title="Command on Languages">
        <div className="overflow-x-auto rounded-[8px] border border-[#edebe9]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#faf9f8] text-[#605e5c]">
              <tr>
                <th className="px-3 py-2 font-semibold">Sr.#</th>
                <th className="px-3 py-2 font-semibold">LANGUAGES</th>
                <th className="px-3 py-2 text-center font-semibold">POOR</th>
                <th className="px-3 py-2 text-center font-semibold">FAIR</th>
                <th className="px-3 py-2 text-center font-semibold">EXCELLENT</th>
              </tr>
            </thead>
            <tbody>
              {form.languages.map((lang, idx) => (
                <tr key={idx} className="border-t border-[#f3f2f1]">
                  <td className="px-3 py-2">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <Input
                      value={lang.language}
                      onChange={(e) => {
                        const next = [...form.languages]
                        next[idx] = { ...next[idx], language: e.target.value }
                        update('languages', next)
                      }}
                    />
                  </td>
                  {(['poor', 'fair', 'excellent'] as const).map((level) => (
                    <td key={level} className="px-3 py-2 text-center">
                      <input
                        type="radio"
                        name={`lang-prof-${idx}`}
                        checked={lang.proficiency === level}
                        onChange={() => {
                          const next = [...form.languages]
                          next[idx] = { ...next[idx], proficiency: level }
                          update('languages', next)
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => update('languages', [...form.languages, { language: '', proficiency: '' }])}
        >
          Add language row
        </Button>
      </Section>

      {/* 3. MEDICAL */}
      <Section id="medical" title="MEDICAL HISTORY">
        <p className="mb-3 text-sm text-[#605e5c]">
          Please provide information of serious accident, illness and disabilities. (Medical Fitness Certificate —
          upload in Documents section)
        </p>
        <Textarea
          rows={5}
          value={form.medical_history}
          onChange={(e) => update('medical_history', e.target.value)}
          placeholder="Write details here, or None if not applicable."
        />
      </Section>

      {/* 4. EDUCATION */}
      <Section id="education" title="ACADEMIC QUALIFICATION">
        <div className="space-y-4">
          {form.educations.map((edu, idx) => (
            <div key={idx} className="grid gap-3 rounded-[8px] border border-[#edebe9] p-4 md:grid-cols-2">
              <div className="md:col-span-2 text-xs font-semibold text-[#605e5c]">Sr. # {idx + 1}</div>
              <Field label="Name of School/College/University Attended">
                <Input
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...form.educations]
                    next[idx] = { ...next[idx], institution: e.target.value }
                    update('educations', next)
                  }}
                />
              </Field>
              <Field label="Detail of Degree/Certificate">
                <Input
                  value={edu.degree_certificate}
                  onChange={(e) => {
                    const next = [...form.educations]
                    next[idx] = { ...next[idx], degree_certificate: e.target.value }
                    update('educations', next)
                  }}
                />
              </Field>
              <Field label="Duration — From">
                <Input
                  type="date"
                  value={edu.from_date}
                  onChange={(e) => {
                    const next = [...form.educations]
                    next[idx] = { ...next[idx], from_date: e.target.value }
                    update('educations', next)
                  }}
                />
              </Field>
              <Field label="Duration — To">
                <Input
                  type="date"
                  value={edu.to_date}
                  onChange={(e) => {
                    const next = [...form.educations]
                    next[idx] = { ...next[idx], to_date: e.target.value }
                    update('educations', next)
                  }}
                />
              </Field>
              <Field label="Percentage / CGPA">
                <Input
                  value={edu.percentage_cgpa}
                  onChange={(e) => {
                    const next = [...form.educations]
                    next[idx] = { ...next[idx], percentage_cgpa: e.target.value }
                    update('educations', next)
                  }}
                />
              </Field>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update('educations', [
                ...form.educations,
                { institution: '', degree_certificate: '', from_date: '', to_date: '', percentage_cgpa: '' },
              ])
            }
          >
            Add education row
          </Button>
        </div>
      </Section>

      {/* 5. EXPERIENCE */}
      <Section id="experience" title="PROFESSIONAL EXPERIENCE">
        <p className="mb-3 rounded-[6px] border border-[#deecf9] bg-[#deecf9]/50 px-3 py-2 text-sm text-[#004578]">
          * Only the basic salary needs to be mentioned, EXCLUDING any form of KPIs, commission or bonus. Enter Gross
          Salary (Tax incl.) — Starting and Leaving.
        </p>
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <Field label="Total Working Experience — Years (In Numbers)">
            <Input
              type="number"
              min={0}
              value={form.total_experience_years}
              onChange={(e) => update('total_experience_years', Number(e.target.value))}
            />
          </Field>
          <Field label="Total Working Experience — Months (In Numbers)">
            <Input
              type="number"
              min={0}
              max={11}
              value={form.total_experience_months}
              onChange={(e) => update('total_experience_months', Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="space-y-4">
          {form.experiences.map((exp, idx) => (
            <div key={idx} className="grid gap-3 rounded-[8px] border border-[#edebe9] p-4 md:grid-cols-2">
              <div className="md:col-span-2 text-xs font-semibold text-[#605e5c]">Sr. # {idx + 1}</div>
              <Field label="Name of Organization">
                <Input
                  value={exp.organization}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], organization: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="Position Held">
                <Input
                  value={exp.position_held}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], position_held: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="From">
                <Input
                  type="date"
                  value={exp.from_date}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], from_date: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="To">
                <Input
                  type="date"
                  value={exp.to_date}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], to_date: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="Reason of Leaving">
                <Input
                  value={exp.reason_of_leaving}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], reason_of_leaving: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="Gross Salary (Tax incl.) — Starting">
                <Input
                  value={exp.starting_salary}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], starting_salary: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
              <Field label="Gross Salary (Tax incl.) — Leaving">
                <Input
                  value={exp.leaving_salary}
                  onChange={(e) => {
                    const next = [...form.experiences]
                    next[idx] = { ...next[idx], leaving_salary: e.target.value }
                    update('experiences', next)
                  }}
                />
              </Field>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update('experiences', [
                ...form.experiences,
                {
                  organization: '',
                  position_held: '',
                  from_date: '',
                  to_date: '',
                  reason_of_leaving: '',
                  starting_salary: '',
                  leaving_salary: '',
                },
              ])
            }
          >
            Add experience row
          </Button>
        </div>
      </Section>

      {/* 6. BLOOD RELATIVES */}
      <Section id="relatives" title="Blood Relatives at IPS">
        <p className="mb-3 text-sm text-[#605e5c]">
          If you have any blood relatives currently working or who have previously worked at IPS, please disclose their
          details. We encourage employees to refer their family members but not in the same department.
        </p>
        <div className="space-y-4">
          {form.blood_relatives.map((r, idx) => (
            <div key={idx} className="grid gap-3 rounded-[8px] border border-[#edebe9] p-4 md:grid-cols-3">
              <Field label="Name">
                <Input
                  value={r.name}
                  onChange={(e) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], name: e.target.value }
                    update('blood_relatives', next)
                  }}
                />
              </Field>
              <Field label="Pseudo">
                <Input
                  value={r.pseudo}
                  onChange={(e) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], pseudo: e.target.value }
                    update('blood_relatives', next)
                  }}
                />
              </Field>
              <Field label="Employment Status (Current/Former)">
                <Select
                  value={r.employment_status || 'current'}
                  onValueChange={(v) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], employment_status: v }
                    update('blood_relatives', next)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">Current</SelectItem>
                    <SelectItem value="former">Former</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Designation">
                <Input
                  value={r.designation}
                  onChange={(e) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], designation: e.target.value }
                    update('blood_relatives', next)
                  }}
                />
              </Field>
              <Field label="Department">
                <Input
                  value={r.department}
                  onChange={(e) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], department: e.target.value }
                    update('blood_relatives', next)
                  }}
                />
              </Field>
              <Field label="Relation">
                <Input
                  value={r.relation}
                  onChange={(e) => {
                    const next = [...form.blood_relatives]
                    next[idx] = { ...next[idx], relation: e.target.value }
                    update('blood_relatives', next)
                  }}
                />
              </Field>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update('blood_relatives', [
                ...form.blood_relatives,
                {
                  name: '',
                  pseudo: '',
                  employment_status: 'current',
                  designation: '',
                  department: '',
                  relation: '',
                },
              ])
            }
          >
            Add relative row
          </Button>
        </div>
      </Section>

      {/* 7. REFERENCES */}
      <Section id="references" title="If you have any reference in IPS, Please Indicate">
        <div className="space-y-4">
          {form.ips_references.map((r, idx) => (
            <div key={idx} className="grid gap-3 rounded-[8px] border border-[#edebe9] p-4 md:grid-cols-3">
              {([
                ['name', 'Name'],
                ['pseudo', 'Pseudo'],
                ['duration', 'Duration'],
                ['designation', 'Designation'],
                ['department', 'Department'],
                ['relation', 'Relation'],
              ] as const).map(([key, label]) => (
                <Field key={key} label={label}>
                  <Input
                    value={r[key]}
                    onChange={(e) => {
                      const next = [...form.ips_references]
                      next[idx] = { ...next[idx], [key]: e.target.value }
                      update('ips_references', next)
                    }}
                  />
                </Field>
              ))}
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              update('ips_references', [
                ...form.ips_references,
                { name: '', pseudo: '', duration: '', designation: '', department: '', relation: '' },
              ])
            }
          >
            Add reference row
          </Button>
          <p className="text-xs text-[#a4262c]">
            ** Hiding or falsifying family and reference details may lead to disqualification/dismissal from employment.
          </p>
        </div>
      </Section>

      {/* 8. HOBBIES */}
      <Section id="hobbies" title="Hobbies / Talents or Extra Curriculars">
        <p className="mb-3 text-sm text-[#605e5c]">
          Please indicate any hobbies/talents or extra curriculars that you take part in.
        </p>
        <Field label="Overall summary">
          <Textarea
            rows={2}
            value={form.hobbies_description}
            onChange={(e) => update('hobbies_description', e.target.value)}
          />
        </Field>
        <div className="mt-4 space-y-3">
          {form.hobbies.map((h, idx) => (
            <div key={idx} className="grid gap-3 rounded-[8px] border border-[#edebe9] p-4 md:grid-cols-2">
              <Field label="Hobby / Talent">
                <Input
                  value={h.title}
                  onChange={(e) => {
                    const next = [...form.hobbies]
                    next[idx] = { ...next[idx], title: e.target.value }
                    update('hobbies', next)
                  }}
                />
              </Field>
              <Field label="Brief description of the extra-curricular">
                <Input
                  value={h.description}
                  onChange={(e) => {
                    const next = [...form.hobbies]
                    next[idx] = { ...next[idx], description: e.target.value }
                    update('hobbies', next)
                  }}
                />
              </Field>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() => update('hobbies', [...form.hobbies, { title: '', description: '' }])}
          >
            Add hobby / talent row
          </Button>
        </div>
      </Section>

      {/* 9. DOCUMENTS */}
      <Section id="documents" title="Required Documents">
        <p className="mb-3 text-sm text-[#605e5c]">
          Upload photograph, CNIC, educational documents, experience letters, certificates, and medical fitness
          certificate.
        </p>
        {!candidateId ? (
          <div className="rounded-[8px] border border-dashed border-[#c8c6c4] p-4">
            <p className="mb-3 text-sm text-[#605e5c]">Save a draft first to attach documents.</p>
            <Button type="button" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate(false)}>
              Save draft & enable uploads
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-3 rounded-[8px] border border-dashed border-[#c8c6c4] bg-[#faf9f8] p-4 md:grid-cols-4">
              <Field label="Document type">
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REQUIRED_DOC_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div className="md:col-span-2">
                <Field label="File">
                  <Input type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                </Field>
              </div>
              <div className="flex items-end">
                <Button className="w-full" disabled={!docFile || uploadingDoc} onClick={uploadDocument}>
                  {uploadingDoc ? 'Uploading…' : 'Upload'}
                </Button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {REQUIRED_DOC_TYPES.map((t) => {
                const uploaded = documents.filter((d) => d.doc_type === t.value)
                return (
                  <div key={t.value} className="rounded-[6px] border border-[#edebe9] p-3 text-sm">
                    <div className="font-semibold">{t.label}</div>
                    <div className={uploaded.length ? 'text-[#0b6a0b]' : 'text-[#a4262c]'}>
                      {uploaded.length ? `${uploaded.length} file(s)` : 'Missing'}
                    </div>
                  </div>
                )
              })}
            </div>
            {documents.length > 0 && (
              <ul className="mt-3 space-y-2 text-sm">
                {documents.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between rounded-[6px] border border-[#f3f2f1] px-3 py-2"
                  >
                    <span>
                      {d.title} <span className="text-[#605e5c]">({d.doc_type})</span>
                    </span>
                    <a className="text-[#0078d4] hover:underline" href={d.file_url} target="_blank" rel="noreferrer">
                      View
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Section>

      {/* 10. DECLARATION */}
      <Section id="declaration" title="Declaration">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Expected Salary">
            <Input value={form.expected_salary} onChange={(e) => update('expected_salary', e.target.value)} />
          </Field>
          <Field label="Date">
            <Input type="date" value={form.signed_at} onChange={(e) => update('signed_at', e.target.value)} />
          </Field>
          <Field label="Signature of Candidate (full name)">
            <Input value={form.signature_name} onChange={(e) => update('signature_name', e.target.value)} />
          </Field>
          <Field label="S/D/W Of (Father’s / Husband’s Name)">
            <Input value={form.father_name} onChange={(e) => update('father_name', e.target.value)} />
          </Field>
        </div>
        <label className="mt-4 flex items-start gap-3 rounded-[8px] border border-[#edebe9] p-4 text-sm leading-6">
          <Checkbox
            checked={form.declaration_accepted}
            onCheckedChange={(v) => update('declaration_accepted', Boolean(v))}
          />
          <span>
            I, {form.signature_name || '________________'} S/D/W Of {form.father_name || '________________'} hereby
            solemnly declare that the information furnished in this application form is true to the best of my knowledge
            and belief. Should at any time, it be discovered that incorrect information has been furnished by me I shall
            stand liable for dismissal from service, besides any other legal recourse open to the Company against me.
          </span>
        </label>
      </Section>
      </fieldset>

      {!locked && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#e1dfdd] bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#605e5c]">
              All fields sync to PostgreSQL. HR dashboards update as soon as you save or submit.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(false)}
              >
                Save draft
              </Button>
              <Button
                type="button"
                disabled={saveMutation.isPending || !form.declaration_accepted}
                onClick={() => saveMutation.mutate(true)}
              >
                Submit application
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-24">
      <CardHeader className="bg-[#faf9f8]">
        <CardTitle className="text-[15px] tracking-wide text-[#004578]">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-5">{children}</CardContent>
    </Card>
  )
}

function Field({
  label,
  children,
  required,
}: {
  label: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required ? <span className="text-[#d13438]"> *</span> : null}
      </Label>
      {children}
    </div>
  )
}
