import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import { formatBytes, formatDate } from '@/lib/utils'
import type { DocumentItem, Paginated } from '@/types'

const DOC_TYPES = [
  { value: 'all', label: 'All types' },
  { value: 'photo', label: 'Photograph' },
  { value: 'cnic', label: 'CNIC' },
  { value: 'education', label: 'Educational Document' },
  { value: 'experience', label: 'Experience Letter' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'medical', label: 'Medical Fitness' },
  { value: 'other', label: 'Other' },
]

export function DocumentsPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [docType, setDocType] = useState('all')

  const { data, isLoading } = useQuery({
    queryKey: ['documents', search, docType],
    queryFn: async () => {
      const params: Record<string, string> = { ordering: '-created_at' }
      if (search) params.search = search
      if (docType !== 'all') params.doc_type = docType
      const { data } = await api.get<Paginated<DocumentItem>>('/documents/', { params })
      return data
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Documents</h1>
        <p className="text-sm text-[#605e5c]">
          {user?.role === 'candidate'
            ? 'Your uploaded onboarding documents.'
            : 'All candidate files stored under media/uploads.'}
        </p>
      </div>

      <Card>
        <CardHeader className="gap-4">
          <CardTitle>Repository</CardTitle>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#a19f9d]" />
              <Input
                className="pl-9"
                placeholder="Search file or candidate…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={docType} onValueChange={setDocType}>
              <SelectTrigger>
                <SelectValue placeholder="Document type" />
              </SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-[#605e5c]">Loading documents…</p>
          ) : (
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#edebe9] text-[#605e5c]">
                  <th className="px-2 py-3 font-semibold">Title</th>
                  <th className="px-2 py-3 font-semibold">Type</th>
                  <th className="px-2 py-3 font-semibold">Size</th>
                  <th className="px-2 py-3 font-semibold">Uploaded</th>
                  <th className="px-2 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {(data?.results || []).map((doc) => (
                  <tr key={doc.id} className="border-b border-[#f3f2f1]">
                    <td className="px-2 py-3">
                      <div className="font-medium">{doc.title || doc.original_name}</div>
                      <div className="text-xs text-[#605e5c]">
                        Candidate #{doc.candidate}
                        {user?.role !== 'candidate' && (
                          <>
                            {' · '}
                            <Link className="text-[#0078d4]" to={`/candidates/${doc.candidate}`}>
                              Open profile
                            </Link>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-3">{doc.doc_type_display}</td>
                    <td className="px-2 py-3">{formatBytes(doc.file_size)}</td>
                    <td className="px-2 py-3">{formatDate(doc.created_at)}</td>
                    <td className="px-2 py-3">
                      <Button asChild variant="outline" size="sm">
                        <a href={doc.file_url} target="_blank" rel="noreferrer">
                          View
                        </a>
                      </Button>
                    </td>
                  </tr>
                ))}
                {!data?.results?.length && (
                  <tr>
                    <td colSpan={5} className="px-2 py-8 text-center text-[#605e5c]">
                      No documents found.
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
