'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye } from 'lucide-react'
import Link from 'next/link'
import Pagination from '@/components/Pagination'
 

interface Candidate {
  _id: string
  name: string
  email: string
  role: string
  createdAt?: string
}

export default function HRCandidatesPage() {
  const { status } = useSession()
  const router = useRouter()

  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [error, setError] = useState<string | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const fetchCandidates = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setInitialLoading(true)
      else setLoading(true)
      setError(null)

      const searchParams = new URLSearchParams({
        role: 'user',
        page: String(currentPage),
        limit: String(itemsPerPage),
      })

      const res = await fetch(`/api/users?${searchParams.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch candidates')
      const data = await res.json()
      setCandidates(data.users)
      setTotalItems(data.pagination.total)
      setTotalPages(data.pagination.pages)
    } catch (e) {
      setError('Failed to load candidates')
    } finally {
      if (isInitial) setInitialLoading(false)
      else setLoading(false)
    }
  }, [currentPage, itemsPerPage])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchCandidates(true)
    }
  }, [status, fetchCandidates])

  useEffect(() => {
    if (status === 'authenticated' && !initialLoading) {
      fetchCandidates(false)
    }
  }, [currentPage, itemsPerPage, status, initialLoading, fetchCandidates])

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  if (initialLoading) {
    return (
      <div className="container mx-auto p-6 hr-theme">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading candidates...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 hr-theme">
      {error && (
        <div className="mb-6 p-4 rounded-md" style={{ backgroundColor: 'var(--hr-peach-light)', borderColor: 'var(--hr-peach-dark)' }}>
          <p className="hr-text-primary">{error}</p>
        </div>
      )}

      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <CardTitle className="hr-text-primary">Candidates</CardTitle>
          <CardDescription className="hr-text-secondary">All registered candidates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {loading && (
              <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-lg">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
                  <span className="text-sm hr-text-primary">Loading...</span>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow className="hr-border-primary">
                  <TableHead className="hr-text-primary font-semibold">Name</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Email</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Role</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Joined</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((u) => (
                  <TableRow key={u._id} className="hr-border-subtle">
                    <TableCell className="hr-text-primary">{u.name}</TableCell>
                    <TableCell className="hr-text-secondary">{u.email}</TableCell>
                    <TableCell>
                      <Badge className="hr-badge-secondary capitalize">{u.role}</Badge>
                    </TableCell>
                    <TableCell className="hr-text-secondary">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}</TableCell>
                    <TableCell>
                      <Link href={`/hr/candidates/${u._id}`}>
                        <Button size="sm" className="hr-btn-primary">
                          <Eye className="w-4 h-4 mr-1" />
                          View Profile
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={setItemsPerPage}
            isLoading={loading}
            theme="hr"
            className="mt-4"
          />
        </CardContent>
      </Card>
    </div>
  )
}


