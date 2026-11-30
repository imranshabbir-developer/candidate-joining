import { useQuery } from '@tanstack/react-query'
import { Building2, Eye, EyeOff, Lock, Mail, Shield, UserRound, Users } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FloatingLottie } from '@/components/FloatingLottie'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import { cn } from '@/lib/utils'
import type { DemoCredential } from '@/types'

const roleIcons: Record<string, typeof Shield> = {
  hr_admin: Shield,
  hr_officer: Users,
  dept_head: Building2,
  candidate: UserRound,
}

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeRole, setActiveRole] = useState<string | null>(null)

  const { data: demos = [] } = useQuery({
    queryKey: ['demo-credentials'],
    queryFn: async () => {
      const { data } = await api.get<DemoCredential[]>('/auth/demo-credentials/')
      return data
    },
  })

  // Candidates land on the fillable form; staff land on dashboard
  if (isAuthenticated) {
    return <Navigate to={user?.role === 'candidate' ? '/my-application' : '/'} replace />
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Welcome, ${user.full_name}`)
      navigate(user.role === 'candidate' ? '/my-application' : '/')
    } catch {
      toast.error('Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  function fillRole(item: DemoCredential) {
    setEmail(item.email)
    setPassword(item.password)
    setActiveRole(item.role)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f3f3] px-4 py-10">
      <style>{`
        @keyframes loginRise {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes floatA {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes floatB {
          0%, 100% { transform: translateY(0) rotate(-2deg); }
          50% { transform: translateY(12px) rotate(2deg); }
        }
        @keyframes floatC {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .login-rise { animation: loginRise 0.55s ease-out both; }
        .float-a { animation: floatA 5.5s ease-in-out infinite; }
        .float-b { animation: floatB 6.5s ease-in-out infinite; }
        .float-c { animation: floatC 7s ease-in-out infinite; }
      `}</style>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 42%, #dceefb 0%, transparent 42%), linear-gradient(#f5f7fa, #eef3f8)',
        }}
      />

      {/* Floating Lottie accents — decorative only */}
      <FloatingLottie
        src="/lottie/analytics.json"
        size={120}
        className="float-a absolute left-[6%] top-[16%] hidden opacity-70 md:block lg:left-[12%]"
      />
      <FloatingLottie
        src="/lottie/documents.json"
        size={110}
        className="float-b absolute bottom-[14%] left-[10%] hidden opacity-70 md:block lg:left-[16%]"
      />
      <FloatingLottie
        src="/lottie/checklist.json"
        size={118}
        className="float-c absolute right-[8%] top-[18%] hidden opacity-70 md:block lg:right-[14%]"
      />

      <div className="login-rise relative z-10 flex w-full max-w-[520px] items-center justify-center gap-3 sm:gap-4">
        <div className="w-full max-w-[420px]">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#0078d4] text-lg font-bold text-white shadow-sm">
              IPS
            </div>
            <div className="text-lg font-semibold text-[#1b1b1b]">IPS Pakistan</div>
            <div className="text-sm text-[#605e5c]">Candidate Onboarding</div>
          </div>

          <div className="overflow-hidden rounded-[14px] border border-[#e1dfdd] bg-white shadow-[0_18px_50px_rgba(15,55,95,0.08)]">
            <div className="border-b border-[#edebe9] bg-gradient-to-r from-[#f8fbff] to-white px-6 py-5 sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0078d4]">
                Secure sign-in
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1b1b1b]">Welcome back</h1>
              <p className="mt-1 text-sm text-[#605e5c]">
                Sign in with your IPS account to continue onboarding.
              </p>
            </div>

            <form className="space-y-5 px-6 py-6 sm:px-8 sm:py-7" onSubmit={onSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Work email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a19f9d]" />
                  <Input
                    id="email"
                    type="email"
                    className="h-11 pl-10"
                    placeholder="name@ips.pk"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a19f9d]" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="h-11 pl-10 pr-11"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#605e5c] hover:bg-[#f3f2f1]"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {activeRole && (
                <div className="rounded-[8px] border border-[#c7e0f4] bg-[#deecf9]/70 px-3 py-2 text-xs text-[#004578]">
                  Quick-filled role:{' '}
                  <span className="font-semibold">
                    {demos.find((d) => d.role === activeRole)?.label}
                  </span>
                </div>
              )}

              <Button type="submit" className="h-11 w-full text-[15px]" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in to dashboard'}
              </Button>
            </form>
          </div>
        </div>

        {/* Role quick-fill bar — right of the form, no card backgrounds */}
        <div className="flex shrink-0 flex-col gap-3">
          {demos.map((item) => {
            const Icon = roleIcons[item.role] || UserRound
            return (
              <button
                key={item.email}
                type="button"
                onClick={() => fillRole(item)}
                className="group flex w-14 flex-col items-center gap-1 bg-transparent px-0 py-1 transition hover:-translate-y-0.5"
                title={`Fill ${item.label}`}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center text-[#0078d4] transition group-hover:text-[#106ebe]',
                    activeRole === item.role && 'text-[#004578]',
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span
                  className={cn(
                    'text-center text-[10px] font-semibold leading-tight text-[#605e5c] group-hover:text-[#1b1b1b]',
                    activeRole === item.role && 'text-[#0078d4]',
                  )}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
