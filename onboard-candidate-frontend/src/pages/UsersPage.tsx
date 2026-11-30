import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import api from '@/lib/api'
import { formatPkMobileDisplay, formatPkMobileInput } from '@/lib/pkFormat'
import { formatDate } from '@/lib/utils'
import type { Paginated, Role, User } from '@/types'

export function UsersPage() {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'hr_officer' as Role,
    department: '',
    phone: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await api.get<Paginated<User>>('/users/', { params: { ordering: 'email' } })
      return data
    },
  })

  const createUser = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/users/', form)
      return data
    },
    onSuccess: () => {
      toast.success('User created')
      setForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'hr_officer',
        department: '',
        phone: '',
      })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
    onError: () => toast.error('Could not create user'),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="text-sm text-[#605e5c]">HR Admin can create staff and candidate login accounts.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Create user</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>First name</Label>
                <Input
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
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
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as Role })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hr_admin">HR Admin</SelectItem>
                  <SelectItem value="hr_officer">HR Officer</SelectItem>
                  <SelectItem value="dept_head">Department Head</SelectItem>
                  <SelectItem value="candidate">Candidate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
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
            <Button className="w-full" disabled={createUser.isPending} onClick={() => createUser.mutate()}>
              Create account
            </Button>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Directory</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {isLoading ? (
              <p className="text-sm text-[#605e5c]">Loading users…</p>
            ) : (
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#edebe9] text-[#605e5c]">
                    <th className="px-2 py-3 font-semibold">Name</th>
                    <th className="px-2 py-3 font-semibold">Role</th>
                    <th className="px-2 py-3 font-semibold">Department</th>
                    <th className="px-2 py-3 font-semibold">Phone</th>
                    <th className="px-2 py-3 font-semibold">Status</th>
                    <th className="px-2 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.results || []).map((u) => (
                    <tr key={u.id} className="border-b border-[#f3f2f1]">
                      <td className="px-2 py-3">
                        <div className="font-medium">{u.full_name}</div>
                        <div className="text-xs text-[#605e5c]">{u.email}</div>
                      </td>
                      <td className="px-2 py-3">{u.role_display}</td>
                      <td className="px-2 py-3">{u.department || '—'}</td>
                      <td className="px-2 py-3">{formatPkMobileDisplay(u.phone)}</td>
                      <td className="px-2 py-3">{u.is_active ? 'Active' : 'Inactive'}</td>
                      <td className="px-2 py-3">{formatDate(u.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
