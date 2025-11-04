'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ArrowLeft, Eye, Filter, Download, FileSpreadsheet, FileText, CheckSquare, Square } from 'lucide-react'
import Link from 'next/link'

interface Submission {
  _id: string
  totalScore: number
  maxTotalScore: number
  submittedAt?: string
  user: {
    _id: string
    name: string
    email: string
  }
  assignment: {
    _id: string
    title: string
    duration: number
  }
}

interface Stats {
  totalSubmissions: number
  averageScore: number
  maxScore: number
  minScore: number
  submittedCount: number
}

export default function AdminSubmissionsPage() {
  const { status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const assignmentId = searchParams.get('assignmentId')
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    status: 'all',
    minScore: '',
    maxScore: '',
    startDate: '',
    endDate: '',
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  })
  const [selectedSubmissions, setSelectedSubmissions] = useState<Set<string>>(new Set())
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSubmissions()
    }
  }, [status, filters, pagination.page, assignmentId])

  const fetchSubmissions = async () => {
    try {
      setLoading(true)
      const searchParams = new URLSearchParams()
      if (assignmentId) searchParams.set('assignmentId', assignmentId)
      Object.entries(filters).forEach(([key, value]) => {
        if (key === 'status') {
          if (value !== 'all') searchParams.set('status', value)
        } else if (value) searchParams.set(key, value as string)
      })
      searchParams.set('page', pagination.page.toString())
      searchParams.set('limit', pagination.limit.toString())

      const response = await fetch(`/api/hr/submissions?${searchParams}`)
      if (!response.ok) throw new Error('Failed to fetch submissions')
      const data = await response.json()
      setSubmissions(data.submissions)
      setStats(data.stats)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Error fetching submissions:', error)
      setError('Failed to load submissions')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const toggleSelection = (id: string) => {
    setSelectedSubmissions(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedSubmissions.size === submissions.length) {
      setSelectedSubmissions(new Set())
    } else {
      setSelectedSubmissions(new Set(submissions.map(s => s._id)))
    }
  }

  const handleExport = async (format: 'pdf' | 'excel') => {
    setIsExporting(true)
    try {
      const submissionIds = selectedSubmissions.size > 0 
        ? Array.from(selectedSubmissions) 
        : undefined

      const res = await fetch('/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionIds,
          format,
          assignmentId: assignmentId || undefined,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Export failed')
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `assessment-results-${Date.now()}.${format === 'excel' ? 'xlsx' : 'pdf'}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error: any) {
      alert(`Export failed: ${error.message}`)
    } finally {
      setIsExporting(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  }

  const getScoreColor = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading submissions...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="mb-6 flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.push('/admin/dashboard')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        <h1 className="text-2xl font-bold">Submissions</h1>
        {assignmentId && (
          <Badge variant="outline">Filtered by Assignment</Badge>
        )}
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Status</label>
              <Select
                value={filters.status}
                onValueChange={(value) => handleFilterChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Min Score</label>
              <Input 
                type="number" 
                placeholder="Min score" 
                value={filters.minScore}
                onChange={(e) => handleFilterChange('minScore', e.target.value)} 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Max Score</label>
              <Input 
                type="number" 
                placeholder="Max score" 
                value={filters.maxScore}
                onChange={(e) => handleFilterChange('maxScore', e.target.value)} 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Start Date</label>
              <Input 
                type="date" 
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)} 
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Submissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSubmissions}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.averageScore.toFixed(1)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Max Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.maxScore}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Min Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.minScore}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Submissions</CardTitle>
              <CardDescription>
                {assignmentId ? 'Submissions for this assignment' : 'All submissions'}
                {selectedSubmissions.size > 0 && ` (${selectedSubmissions.size} selected)`}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {selectedSubmissions.size > 0 && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={isExporting}
                  >
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    Export Excel
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={isExporting}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                </>
              )}
              {submissions.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleSelectAll}
                >
                  {selectedSubmissions.size === submissions.length ? (
                    <>
                      <CheckSquare className="w-4 h-4 mr-2" />
                      Deselect All
                    </>
                  ) : (
                    <>
                      <Square className="w-4 h-4 mr-2" />
                      Select All
                    </>
                  )}
                </Button>
              )}
              {pagination.pages > 1 && (
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline"
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <span className="px-2 text-sm whitespace-nowrap">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <Button 
                  variant="outline"
                  disabled={pagination.page === pagination.pages}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedSubmissions.size === submissions.length && submissions.length > 0}
                      onChange={toggleSelectAll}
                      className="cursor-pointer"
                    />
                  </TableHead>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      No submissions found
                    </TableCell>
                  </TableRow>
                ) : (
                  submissions.map((submission) => (
                    <TableRow key={submission._id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedSubmissions.has(submission._id)}
                          onChange={() => toggleSelection(submission._id)}
                          className="cursor-pointer"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{submission.user.name}</div>
                          <div className="text-sm text-muted-foreground">{submission.user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{submission.assignment.title}</TableCell>
                      <TableCell>
                        <span className={getScoreColor(submission.totalScore, submission.maxTotalScore)}>
                          {submission.totalScore}/{submission.maxTotalScore}
                        </span>
                      </TableCell>
                      <TableCell>
                        {Math.round((submission.totalScore / submission.maxTotalScore) * 100)}%
                      </TableCell>
                      <TableCell>
                        {submission.submittedAt ? formatDate(submission.submittedAt) : 'Not submitted'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={submission.submittedAt ? 'default' : 'secondary'}>
                          {submission.submittedAt ? 'Submitted' : 'Draft'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Link href={`/hr/submissions/${submission._id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

