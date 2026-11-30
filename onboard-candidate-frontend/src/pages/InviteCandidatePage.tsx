import { useMutation } from '@tanstack/react-query'
import { Copy, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { formatCnicInput, formatPkMobileInput } from '@/lib/pkFormat'

type InviteResult = {
  message: string
  login_email: string
  temporary_password: string
  candidate: { id: number; full_name: string }
}

export function InviteCandidatePage() {
  const [form, setForm] = useState({
    email: '',
    password: 'Cand@123',
    first_name: '',
    last_name: '',
    phone: '',
    department: '',
    position_applied: '',
    cnic: '',
  })
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null)

  const invite = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<InviteResult>('/candidates/invite/', form)
      return data
    },
    onSuccess: (data) => {
      setInviteResult(data)
      toast.success('Candidate invited — they can now fill the form from home')
      setForm({
        email: '',
        password: 'Cand@123',
        first_name: '',
        last_name: '',
        phone: '',
        department: '',
        position_applied: '',
        cnic: '',
      })
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: Record<string, unknown> } })?.response?.data
      const first =
        detail && typeof detail === 'object'
          ? Object.values(detail).flat?.()?.[0] || JSON.stringify(detail)
          : 'Invite failed'
      toast.error(String(first))
    },
  })

  function copyCredentials() {
    if (!inviteResult) return
    const text = `IPS Onboarding Login\nEmail: ${inviteResult.login_email}\nPassword: ${inviteResult.temporary_password}\nURL: ${window.location.origin}/login\n\nPlease fill your joining form from home before visiting IPS.`
    navigator.clipboard.writeText(text)
    toast.success('Credentials copied')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Invite candidate</h1>
          <p className="text-sm text-[#605e5c]">
            Create a login so the candidate can fill the full onboarding form from home before joining.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/candidates">Back to candidates</Link>
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#0078d4]" />
              Candidate account
            </CardTitle>
            <CardDescription>
              After invite, share email/password with the candidate. Their draft appears in the HR candidates list
              immediately and updates live as they save or submit.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>First name</Label>
                <Input
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Last name</Label>
                <Input
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email (login)</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="candidate@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Temporary password</Label>
              <Input
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: formatPkMobileInput(e.target.value) })}
                placeholder="0300-1234567"
                inputMode="tel"
                maxLength={12}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Department</Label>
                <Input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Position applied</Label>
                <Input
                  value={form.position_applied}
                  onChange={(e) => setForm({ ...form, position_applied: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>CNIC (optional — candidate can complete later)</Label>
              <Input
                value={form.cnic}
                onChange={(e) => setForm({ ...form, cnic: formatCnicInput(e.target.value) })}
                placeholder="35202-1234567-1"
                inputMode="numeric"
                maxLength={15}
              />
            </div>
            <Button
              className="w-full"
              disabled={invite.isPending || !form.email || !form.first_name || !form.password}
              onClick={() => invite.mutate()}
            >
              {invite.isPending ? 'Inviting…' : 'Invite candidate to fill from home'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How it works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#605e5c]">
            <ol className="list-decimal space-y-2 pl-5">
              <li>HR invites the candidate and shares login credentials.</li>
              <li>Candidate signs in from home and opens <strong>My Application</strong>.</li>
              <li>They complete personal, education, experience, relatives, hobbies, documents, and declaration.</li>
              <li>Saving draft or submitting writes to PostgreSQL via the API.</li>
              <li>HR Admin, HR Officer, and Dept Head see the same live record on Candidates / Dashboard.</li>
            </ol>

            {inviteResult && (
              <div className="mt-4 rounded-[8px] border border-[#c7e0f4] bg-[#deecf9]/60 p-4 text-[#004578]">
                <p className="font-semibold text-[#1b1b1b]">{inviteResult.message}</p>
                <p className="mt-2 text-sm">
                  Email: <strong>{inviteResult.login_email}</strong>
                </p>
                <p className="text-sm">
                  Password: <strong>{inviteResult.temporary_password}</strong>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={copyCredentials}>
                    <Copy className="h-4 w-4" />
                    Copy credentials
                  </Button>
                  <Button asChild size="sm">
                    <Link to={`/candidates/${inviteResult.candidate.id}`}>Open candidate record</Link>
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
