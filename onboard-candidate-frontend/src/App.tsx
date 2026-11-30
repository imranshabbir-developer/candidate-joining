import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/context/AuthContext'
import { CandidateDetailPage } from '@/pages/CandidateDetailPage'
import { CandidateFormPage } from '@/pages/CandidateFormPage'
import { CandidatesPage } from '@/pages/CandidatesPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { DocumentsPage } from '@/pages/DocumentsPage'
import { InviteCandidatePage } from '@/pages/InviteCandidatePage'
import { LoginPage } from '@/pages/LoginPage'
import { MyApplicationPage } from '@/pages/MyApplicationPage'
import { UsersPage } from '@/pages/UsersPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route element={<ProtectedRoute roles={['hr_admin', 'hr_officer']} />}>
                  <Route path="candidates/invite" element={<InviteCandidatePage />} />
                  <Route path="candidates/new" element={<CandidateFormPage mode="hr" />} />
                  <Route path="candidates/:id/edit" element={<CandidateFormPage mode="hr" />} />
                </Route>
                <Route element={<ProtectedRoute roles={['hr_admin', 'hr_officer', 'dept_head']} />}>
                  <Route path="candidates" element={<CandidatesPage />} />
                  <Route path="candidates/:id" element={<CandidateDetailPage />} />
                </Route>
                <Route element={<ProtectedRoute roles={['candidate']} />}>
                  <Route path="my-application" element={<MyApplicationPage />} />
                </Route>
                <Route path="documents" element={<DocumentsPage />} />
                <Route element={<ProtectedRoute roles={['hr_admin']} />}>
                  <Route path="users" element={<UsersPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  )
}
