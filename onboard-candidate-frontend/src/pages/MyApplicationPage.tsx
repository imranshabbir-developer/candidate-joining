import { Home } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { CandidateFormPage } from './CandidateFormPage'

/**
 * Candidate home-fill entry point.
 * Always mounts the full editable Job Application Form (inputs, selects, textareas, checkboxes).
 * Never show a read-only summary here — that is what blocked data entry before.
 */
export function MyApplicationPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-[#c7e0f4] bg-[#deecf9]/70 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0078d4] text-white">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#1b1b1b]">
              {user?.first_name ? `Welcome, ${user.first_name}` : 'Welcome'} — fill your joining form
            </h1>
            <p className="mt-1 text-sm leading-6 text-[#004578]">
              Use the input boxes, dropdowns, text areas and checkboxes below. Save draft anytime; submit when
              complete. Demo Candidate login: <strong>newjoiner@example.com</strong> / <strong>Cand@123</strong>
            </p>
          </div>
        </div>
      </div>

      <CandidateFormPage mode="candidate" />
    </div>
  )
}
