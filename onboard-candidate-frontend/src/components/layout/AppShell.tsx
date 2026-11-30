import {
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['hr_admin', 'hr_officer', 'dept_head', 'candidate'] },
  { to: '/candidates', label: 'Candidates', icon: Briefcase, roles: ['hr_admin', 'hr_officer', 'dept_head'] },
  { to: '/my-application', label: 'My Application', icon: UserRound, roles: ['candidate'] },
  { to: '/documents', label: 'Documents', icon: FileText, roles: ['hr_admin', 'hr_officer', 'dept_head', 'candidate'] },
  { to: '/users', label: 'Users', icon: Users, roles: ['hr_admin'] },
]

export function AppShell() {
  const { user, logout, hasRole } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const items = navItems.filter((item) => hasRole(...(item.roles as never[])))

  return (
    <div className="flex min-h-screen bg-[#f3f3f3] text-[#1b1b1b]">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#e1dfdd] bg-white transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-[#e1dfdd] px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#0078d4] text-sm font-bold text-white">
            IPS
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">IPS Pakistan</div>
            <div className="text-xs text-[#605e5c]">Onboarding</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm font-medium text-[#323130] hover:bg-[#f3f2f1]',
                  isActive && 'bg-[#deecf9] text-[#004578]',
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {open && (
        <button
          className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#e1dfdd] bg-white px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen((v) => !v)}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link to="/" className="text-sm font-semibold lg:hidden">
              IPS Pakistan
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{user?.full_name}</div>
              <div className="text-xs text-[#605e5c]">{user?.role_display}</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </header>

        <main className="min-h-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
