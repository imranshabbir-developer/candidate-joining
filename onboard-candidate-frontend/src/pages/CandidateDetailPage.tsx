import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import { formatCnicDisplay, formatPkMobileDisplay } from '@/lib/pkFormat'
import { formatBytes, formatDate } from '@/lib/utils'
import type { ApplicationStatus, CandidateDetail } from '@/types'

const NEXT_ACTIONS: Record<string, { status: ApplicationStatus; label: string }[]> = {
  draft: [{ status: 'submitted', label: 'Mark submitted' }],
  submitted: [{ status: 'under_review', label: 'Start review' }],
  under_review: [
    { status: 'documents_verified', label: 'Verify documents' },
    { status: 'rejected', label: 'Reject' },
  ],
  documents_verified: [
    { status: 'approved', label: 'Approve' },
    { status: 'rejected', label: 'Reject' },
  ],
  rejected: [{ status: 'under_review', label: 'Reopen review' }],
  approved: [],
}

export function CandidateDetailPage() {
  const { id } = useParams()
  const { isHr, user } = useAuth()
  const qc = useQueryClient()
  const [notes, setNotes] = useState('')
  const [docType, setDocType] = useState('cnic')
  const [file, setFile] = useState<File | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const { data } = await api.get<CandidateDetail>(`/candidates/${id}/`)
      return data
    },
    enabled: Boolean(id),
  })

  const transition = useMutation({
    mutationFn: async (status: ApplicationStatus) => {
      const { data } = await api.post(`/candidates/${id}/transition/`, { status, notes })
      return data
    },
    onSuccess: () => {
      toast.success('Status updated')
      qc.invalidateQueries({ queryKey: ['candidate', id] })
      qc.invalidateQueries({ queryKey: ['candidates'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
      setNotes('')
    },
    onError: () => toast.error('Could not update status'),
  })

  const upload = useMutation({
    mutationFn: async () => {
      if (!file || !id) throw new Error('Missing file')
      const form = new FormData()
      form.append('candidate', id)
      form.append('doc_type', docType)
      form.append('title', file.name)
      form.append('file', file)
      const { data } = await api.post('/documents/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    },
    onSuccess: () => {
      toast.success('Document uploaded')
      setFile(null)
      qc.invalidateQueries({ queryKey: ['candidate', id] })
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: () => toast.error('Upload failed'),
  })

  if (isLoading || !data) {
    return <div className="text-sm text-[#605e5c]">Loading candidate…</div>
  }

  const actions = NEXT_ACTIONS[data.status] || []

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
            <Link to="/candidates">
              <ArrowLeft className="h-4 w-4" />
              Back to candidates
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{data.full_name}</h1>
            <StatusBadge status={data.status} label={data.status_display} />
          </div>
          <p className="text-sm text-[#605e5c]">
            {data.position_applied || 'Position TBD'} · {data.department || 'Department TBD'} · CNIC{' '}
            {formatCnicDisplay(data.cnic)}
          </p>
        </div>
        {isHr && data.status === 'draft' && (
          <Button asChild variant="outline">
            <Link to={`/candidates/${data.id}/edit`}>Edit application</Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
            <Field label="Name (as per CNIC)" value={data.full_name} />
            <Field label="CNIC" value={formatCnicDisplay(data.cnic)} />
            <Field label="Father's name" value={data.father_name} />
            <Field label="Gender" value={data.gender} />
            <Field label="Date of birth" value={formatDate(data.date_of_birth)} />
            <Field label="Religion" value={data.religion} />
            <Field label="Blood group" value={data.blood_group} />
            <Field label="Marital status" value={data.marital_status} />
            <Field label="Email Address" value={data.email} />
            <Field label="Personal Contact" value={formatPkMobileDisplay(data.personal_contact)} />
            <Field label="Emergency Contact #1" value={formatPkMobileDisplay(data.emergency_contact_1)} />
            <Field label="Relation (Emergency #1)" value={data.emergency_relation_1} />
            <Field label="Emergency Contact #2" value={formatPkMobileDisplay(data.emergency_contact_2)} />
            <Field label="Relation (Emergency #2)" value={data.emergency_relation_2} />
            <Field label="Department" value={data.department} />
            <Field label="Position Applied" value={data.position_applied} />
            <div className="sm:col-span-2">
              <Field label="Present Address" value={data.present_address} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Permanent Address" value={data.permanent_address} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Medical History" value={data.medical_history} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Review actions</CardTitle>
            <CardDescription>Advance the onboarding workflow</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(isHr || user?.role === 'dept_head') && actions.length > 0 ? (
              <>
                <Textarea
                  placeholder="Review notes (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <Button
                      key={action.status}
                      variant={action.status === 'rejected' ? 'danger' : 'default'}
                      disabled={transition.isPending}
                      onClick={() => transition.mutate(action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#605e5c]">No pending actions for this status.</p>
            )}
            {data.review_notes && (
              <div className="rounded-[6px] bg-[#f3f2f1] p-3 text-sm">
                <div className="font-semibold">Latest notes</div>
                <p className="text-[#605e5c]">{data.review_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Education</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.educations.map((edu, idx) => (
              <div key={idx} className="rounded-[6px] border border-[#edebe9] p-3 text-sm">
                <div className="font-semibold">{edu.degree_certificate}</div>
                <div className="text-[#605e5c]">{edu.institution}</div>
                <div className="text-xs text-[#605e5c]">
                  {formatDate(edu.from_date)} – {formatDate(edu.to_date)} · {edu.percentage_cgpa || 'N/A'}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Professional experience</CardTitle>
            <CardDescription>
              Total: {data.total_experience_years}y {data.total_experience_months}m · Expected salary:{' '}
              {data.expected_salary || '—'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.experiences.map((exp, idx) => (
              <div key={idx} className="rounded-[6px] border border-[#edebe9] p-3 text-sm">
                <div className="font-semibold">{exp.position_held}</div>
                <div className="text-[#605e5c]">{exp.organization}</div>
                <div className="text-xs text-[#605e5c]">
                  {formatDate(exp.from_date)} – {formatDate(exp.to_date)} · Left: {exp.reason_of_leaving || '—'}
                </div>
                <div className="mt-1 text-xs text-[#605e5c]">
                  Gross salary — Starting: {exp.starting_salary || '—'} · Leaving: {exp.leaving_salary || '—'}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Languages</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[360px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#edebe9] text-[#605e5c]">
                  <th className="px-2 py-2">Language</th>
                  <th className="px-2 py-2">Poor</th>
                  <th className="px-2 py-2">Fair</th>
                  <th className="px-2 py-2">Excellent</th>
                </tr>
              </thead>
              <tbody>
                {data.languages.map((l, idx) => (
                  <tr key={idx} className="border-b border-[#f3f2f1]">
                    <td className="px-2 py-2 font-medium">{l.language}</td>
                    <td className="px-2 py-2">{l.proficiency === 'poor' ? '✓' : ''}</td>
                    <td className="px-2 py-2">{l.proficiency === 'fair' ? '✓' : ''}</td>
                    <td className="px-2 py-2">{l.proficiency === 'excellent' ? '✓' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hobbies / extra curriculars</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {data.hobbies_description && <p className="text-[#605e5c]">{data.hobbies_description}</p>}
            {data.hobbies.length === 0 && !data.hobbies_description && (
              <p className="text-[#605e5c]">None provided.</p>
            )}
            {data.hobbies.map((h, idx) => (
              <div key={idx} className="rounded-[6px] border border-[#edebe9] p-3">
                <div className="font-semibold">{h.title}</div>
                <div className="text-[#605e5c]">{h.description || '—'}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Blood relatives at IPS</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {data.blood_relatives.length === 0 && <p className="text-[#605e5c]">None disclosed.</p>}
            {data.blood_relatives.map((r, idx) => (
              <div key={idx} className="rounded-[6px] border border-[#edebe9] p-3">
                <div className="font-semibold">
                  {r.name} {r.pseudo ? `(${r.pseudo})` : ''}
                </div>
                <div className="text-[#605e5c]">
                  {r.employment_status || '—'} · {r.designation || '—'} · {r.department || '—'} · {r.relation || '—'}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>IPS references</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {data.ips_references.length === 0 && <p className="text-[#605e5c]">None indicated.</p>}
            {data.ips_references.map((r, idx) => (
              <div key={idx} className="rounded-[6px] border border-[#edebe9] p-3">
                <div className="font-semibold">
                  {r.name} {r.pseudo ? `(${r.pseudo})` : ''}
                </div>
                <div className="text-[#605e5c]">
                  Duration: {r.duration || '—'} · {r.designation || '—'} · {r.department || '—'} · {r.relation || '—'}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Declaration</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <Field label="Expected salary" value={data.expected_salary?.toString() || '—'} />
            <Field label="Declaration accepted" value={data.declaration_accepted ? 'Yes' : 'No'} />
            <Field label="Signature of candidate" value={data.signature_name} />
            <Field label="Date" value={formatDate(data.signed_at)} />
            <div className="sm:col-span-2 text-[#605e5c]">
              I, {data.signature_name || '—'} S/D/W of {data.father_name || '—'}, declared the application information
              true to the best of my knowledge.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.status_history.map((h) => (
              <div key={h.id} className="border-l-2 border-[#0078d4] pl-3 text-sm">
                <div className="font-semibold">
                  {h.from_status_display || 'Created'} → {h.to_status_display}
                </div>
                <div className="text-xs text-[#605e5c]">
                  {h.changed_by_name || 'System'} · {formatDate(h.created_at)}
                </div>
                {h.notes && <p className="text-[#605e5c]">{h.notes}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Uploaded files for this candidate</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(isHr || user?.role === 'candidate') && (
            <div className="grid gap-3 rounded-[8px] border border-dashed border-[#c8c6c4] bg-[#faf9f8] p-4 md:grid-cols-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['photo', 'cnic', 'education', 'experience', 'certificate', 'medical', 'other'].map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>File</Label>
                <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </div>
              <div className="flex items-end">
                <Button className="w-full" disabled={!file || upload.isPending} onClick={() => upload.mutate()}>
                  <Upload className="h-4 w-4" />
                  Upload
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#edebe9] text-[#605e5c]">
                  <th className="px-2 py-2">Title</th>
                  <th className="px-2 py-2">Type</th>
                  <th className="px-2 py-2">Size</th>
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2">Open</th>
                </tr>
              </thead>
              <tbody>
                {data.documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-[#f3f2f1]">
                    <td className="px-2 py-2">{doc.title}</td>
                    <td className="px-2 py-2">{doc.doc_type_display}</td>
                    <td className="px-2 py-2">{formatBytes(doc.file_size)}</td>
                    <td className="px-2 py-2">{formatDate(doc.created_at)}</td>
                    <td className="px-2 py-2">
                      <a className="text-[#0078d4] hover:underline" href={doc.file_url} target="_blank" rel="noreferrer">
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-[#605e5c]">{label}</div>
      <div className="mt-1 text-[#1b1b1b]">{value || '—'}</div>
    </div>
  )
}
