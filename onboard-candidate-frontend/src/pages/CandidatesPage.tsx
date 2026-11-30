import { useQuery } from '@tanstack/react-query'
import { Plus, Search, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { formatCnicDisplay, formatPkMobileDisplay } from '@/lib/pkFormat'
import type { CandidateListItem, Paginated } from '@/types'

const STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'documents_verified', label: 'Documents Verified' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

export function CandidatesPage() {
  const { isHr } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [department, setDepartment] = useState('all')

  const { data, isLoading } = useQuery({
    queryKey: ['candidates', search, status, department],
    queryFn: async () => {
      const params: Record<string, string> = { ordering: '-updated_at' }
      if (search) params.search = search
      if (status !== 'all') params.status = status
      if (department !== 'all') params.department = department
      const { data } = await api.get<Paginated<CandidateListItem>>('/candidates/', { params })
      return data
    },
  })

  const departments = useMemo(() => {
    const set = new Set((data?.results || []).map((c) => c.department).filter(Boolean))
    return ['all', ...Array.from(set)]
  }, [data])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Candidates</h1>
          <p className="text-sm text-[#605e5c]">Track onboarding applications and document readiness.</p>
        </div>
        {isHr && (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/candidates/invite">
                <UserPlus className="h-4 w-4" />
                Invite to fill from home
              </Link>
            </Button>
            <Button asChild>
              <Link to="/candidates/new">
                <Plus className="h-4 w-4" />
                New candidate
              </Link>
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="gap-4">
          <CardTitle>All applications</CardTitle>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#a19f9d]" />
              <Input
                className="pl-9"
                placeholder="Search name, CNIC, email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d === 'all' ? 'All departments' : d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-[#605e5c]">Loading candidates…</p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#edebe9] text-[#605e5c]">
                  <th className="px-2 py-3 font-semibold">Name</th>
                  <th className="px-2 py-3 font-semibold">Position</th>
                  <th className="px-2 py-3 font-semibold">Department</th>
                  <th className="px-2 py-3 font-semibold">Status</th>
                  <th className="px-2 py-3 font-semibold">Docs</th>
                  <th className="px-2 py-3 font-semibold">Updated</th>
                </tr>
              </thead>
              <tbody>
                {(data?.results || []).map((c) => (
                  <tr key={c.id} className="border-b border-[#f3f2f1] hover:bg-[#faf9f8]">
                    <td className="px-2 py-3">
                      <Link to={`/candidates/${c.id}`} className="font-semibold text-[#0078d4] hover:underline">
                        {c.full_name}
                      </Link>
                      <div className="text-xs text-[#605e5c]">{c.email}</div>
                      <div className="text-xs text-[#605e5c]">
                        CNIC {formatCnicDisplay(c.cnic)}
                        {c.personal_contact ? ` · ${formatPkMobileDisplay(c.personal_contact)}` : ''}
                      </div>
                    </td>
                    <td className="px-2 py-3">{c.position_applied || '—'}</td>
                    <td className="px-2 py-3">{c.department || '—'}</td>
                    <td className="px-2 py-3">
                      <StatusBadge status={c.status} label={c.status_display} />
                    </td>
                    <td className="px-2 py-3">{c.documents_count}</td>
                    <td className="px-2 py-3">{formatDate(c.updated_at)}</td>
                  </tr>
                ))}
                {!data?.results?.length && (
                  <tr>
                    <td colSpan={6} className="px-2 py-8 text-center text-[#605e5c]">
                      No candidates match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
