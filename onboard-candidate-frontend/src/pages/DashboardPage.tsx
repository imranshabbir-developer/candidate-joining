import { useQuery } from '@tanstack/react-query'
import { FileText, FolderOpen, UserCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { StatusBadge } from '@/components/StatusBadge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { DashboardStats } from '@/types'

const COLORS = ['#0078d4', '#107c10', '#ffb900', '#d13438', '#8764b8', '#00b7c3']

export function DashboardPage() {
  const { user, isHr } = useAuth()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data } = await api.get<DashboardStats>('/dashboard/stats/')
      return data
    },
  })

  if (isLoading || !data) {
    return <div className="text-sm text-[#605e5c]">Loading dashboard…</div>
  }

  const kpis = [
    { label: 'Total candidates', value: data.totals.total_candidates, icon: Users },
    { label: 'Pending review', value: data.totals.pending_review, icon: UserCheck },
    { label: 'Documents', value: data.totals.total_documents, icon: FolderOpen },
    {
      label: isHr ? 'Active users' : 'Approved',
      value: isHr ? data.totals.active_users : data.totals.approved,
      icon: FileText,
    },
  ]

  const isCandidate = user?.role === 'candidate'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-[#605e5c]">
            {isCandidate
              ? `Welcome, ${user?.full_name}. Complete your joining form from home — HR sees your live data.`
              : `Welcome back, ${user?.full_name}. Live onboarding overview for IPS HR.`}
          </p>
        </div>
        {isCandidate && (
          <Button asChild>
            <Link to="/my-application">Open my application form</Link>
          </Button>
        )}
        {isHr && (
          <Button asChild variant="outline">
            <Link to="/candidates/invite">Invite candidate (fill from home)</Link>
          </Button>
        )}
      </div>

      {isCandidate && (
        <Card className="border-[#c7e0f4] bg-[#deecf9]/40">
          <CardContent className="py-5 text-sm text-[#004578]">
            Please fill personal details, education, experience, documents, and declaration before visiting IPS. Use{' '}
            <Link className="font-semibold text-[#0078d4] underline" to="/my-application">
              My Application
            </Link>{' '}
            anytime. Draft saves and final submit both write to the company database.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-center gap-4 py-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#deecf9] text-[#0078d4]">
                <kpi.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-2xl font-semibold">{kpi.value}</div>
                <div className="text-sm text-[#605e5c]">{kpi.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Applications by status</CardTitle>
            <CardDescription>Current pipeline distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.status_counts}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {data.status_counts.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By department</CardTitle>
            <CardDescription>Where candidates are applying</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_department}>
                <CartesianGrid strokeDasharray="3 3" stroke="#edebe9" />
                <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0078d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Monthly intake</CardTitle>
            <CardDescription>Applications created over time</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#edebe9" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#106ebe" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest candidate updates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recent_candidates.length === 0 && (
              <p className="text-sm text-[#605e5c]">No candidates yet.</p>
            )}
            {data.recent_candidates.map((c) => (
              <Link
                key={c.id}
                to={user?.role === 'candidate' ? '/my-application' : `/candidates/${c.id}`}
                className="block rounded-[6px] border border-[#edebe9] px-3 py-2 hover:bg-[#f3f2f1]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{c.full_name}</div>
                  <StatusBadge status={c.status} label={c.status_display} />
                </div>
                <div className="mt-1 text-xs text-[#605e5c]">
                  {c.position_applied || 'Role TBD'} · {formatDate(c.updated_at)}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
