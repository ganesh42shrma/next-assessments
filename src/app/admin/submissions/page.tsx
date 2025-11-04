'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Download, Mail, Eye, Filter, ChevronDown, ChevronUp } from 'lucide-react'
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

interface Assignment {
  _id: string
  title: string
}

interface Candidate {
  _id: string
  name: string
  email: string
}

export default function AdminSubmissionsPage() {
  const { status } = useSession()
  const router = useRouter()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loadingFilters, setLoadingFilters] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [filters, setFilters] = useState({
    status: 'all',
    assignmentId: '',
    userId: '',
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

  useEffect(() => {
    if (status === 'authenticated') {
      fetchFilterOptions()
    }
  }, [status])

  useEffect(() => {
    if (status === 'authenticated' && !loadingFilters) {
      fetchSubmissions()
    }
  }, [status, filters, pagination.page, loadingFilters])

  const fetchFilterOptions = async () => {
    try {
      setLoadingFilters(true)
      const [assignmentsRes, candidatesRes] = await Promise.all([
        fetch('/api/assignments?limit=1000'),
        fetch('/api/users?role=user&limit=1000'),
      ])

      if (assignmentsRes.ok) {
        const assignmentsData = await assignmentsRes.json()
        setAssignments(assignmentsData.assignments || [])
      }

      if (candidatesRes.ok) {
        const candidatesData = await candidatesRes.json()
        setCandidates(candidatesData.users || [])
      }
    } catch (error) {
      console.error('Error fetching filter options:', error)
    } finally {
      setLoadingFilters(false)
    }
  }

  const fetchSubmissions = async () => {
    try {
      setLoading(true)
      const searchParams = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (key === 'status') {
          if (value !== 'all') searchParams.set('status', value as string)
        } else if (value && value !== '') {
          searchParams.set(key, value as string)
        }
      })
      searchParams.set('page', pagination.page.toString())
      searchParams.set('limit', pagination.limit.toString())

      const response = await fetch(`/api/admin/submissions?${searchParams}`)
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

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  if (status === 'loading' || loading || loadingFilters) {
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
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-2">Submissions</h1>
        <p className="text-sm text-muted-foreground">View and manage all candidate submissions</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Submissions</CardDescription>
              <CardTitle className="text-2xl">{stats.totalSubmissions}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average Score</CardDescription>
              <CardTitle className="text-2xl">{stats.averageScore.toFixed(1)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Max Score</CardDescription>
              <CardTitle className="text-2xl">{stats.maxScore}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Min Score</CardDescription>
              <CardTitle className="text-2xl">{stats.minScore}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Submitted</CardDescription>
              <CardTitle className="text-2xl">{stats.submittedCount}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen} className="mb-6">
        <Card>
          <CardHeader>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 hover:bg-transparent">
                <CardTitle className="flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Filters
                </CardTitle>
                {filtersOpen ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
              </Button>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <label className="text-sm font-medium mb-1 block">Assignment</label>
                  <Select
                    value={filters.assignmentId || 'all'}
                    onValueChange={(value) => handleFilterChange('assignmentId', value === 'all' ? '' : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All assignments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All assignments</SelectItem>
                      {assignments.map((assignment) => (
                        <SelectItem key={assignment._id} value={assignment._id}>
                          {assignment.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">Candidate</label>
                  <Select
                    value={filters.userId || 'all'}
                    onValueChange={(value) => handleFilterChange('userId', value === 'all' ? '' : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All candidates" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All candidates</SelectItem>
                      {candidates.map((candidate) => (
                        <SelectItem key={candidate._id} value={candidate._id}>
                          {candidate.name} ({candidate.email})
                        </SelectItem>
                      ))}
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

                <div>
                  <label className="text-sm font-medium mb-1 block">End Date</label>
                  <Input 
                    type="date" 
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange('endDate', e.target.value)} 
                  />
                </div>

                <div className="flex items-end">
                  <Button 
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setFilters({
                        status: 'all',
                        assignmentId: '',
                        userId: '',
                        minScore: '',
                        maxScore: '',
                        startDate: '',
                        endDate: '',
                      })
                      setPagination(prev => ({ ...prev, page: 1 }))
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>All Submissions</CardTitle>
              <CardDescription>Filtered submissions with pagination</CardDescription>
            </div>
            {pagination.pages > 1 && (
              <div className="flex items-center gap-2">
                <Button 
                  type="button"
                  variant="outline" 
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <span className="px-2 text-sm whitespace-nowrap">Page {pagination.page} of {pagination.pages}</span>
                <Button 
                  type="button"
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
                  <TableHead className="font-semibold">Candidate</TableHead>
                  <TableHead className="font-semibold">Assignment</TableHead>
                  <TableHead className="font-semibold">Score</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Submitted</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No submissions found
                    </TableCell>
                  </TableRow>
                ) : (
                  submissions.map((submission) => (
                    <TableRow key={submission._id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{submission.user.name}</div>
                          <div className="text-sm text-muted-foreground" title={submission.user.email}>
                            {truncateText(submission.user.email, 25)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium" title={submission.assignment.title}>
                          {truncateText(submission.assignment.title, 20)}
                        </div>
                        <div className="text-sm text-muted-foreground">{submission.assignment.duration} min</div>
                      </TableCell>
                      <TableCell>
                        <div className={`font-bold ${getScoreColor(submission.totalScore, submission.maxTotalScore)}`}>
                          {submission.totalScore}/{submission.maxTotalScore}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {submission.maxTotalScore > 0
                            ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
                            : 0}%
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={submission.submittedAt ? 'default' : 'secondary'}>
                          {submission.submittedAt ? 'Submitted' : 'Draft'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {submission.submittedAt ? formatDate(submission.submittedAt) : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            type="button"
                            size="sm" 
                            className="bg-black text-white hover:bg-black/90"
                            asChild 
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link href={`/admin/submissions/${submission._id}`}>
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Link>
                          </Button>
                          <Button 
                            type="button"
                            size="sm" 
                            className="bg-black text-white hover:bg-black/90"
                            onClick={async (e) => { 
                              e.stopPropagation()
                              try {
                                const response = await fetch(`/api/admin/submissions/${submission._id}/pdf`)
                                if (!response.ok) {
                                  const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
                                  throw new Error(errorData.error || 'Failed to generate PDF')
                                }
                                const blob = await response.blob()
                                if (blob.size === 0) {
                                  throw new Error('PDF file is empty')
                                }
                                const url = window.URL.createObjectURL(blob)
                                const a = document.createElement('a')
                                a.href = url
                                a.download = `assessment-report-${submission._id}.pdf`
                                document.body.appendChild(a)
                                a.click()
                                window.URL.revokeObjectURL(url)
                                document.body.removeChild(a)
                              } catch (err: any) {
                                alert(`Failed to download PDF: ${err.message || 'Unknown error'}`)
                                console.error('Error downloading PDF:', err)
                              }
                            }}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            PDF
                          </Button>
                          <Button 
                            type="button"
                            size="sm" 
                            className="bg-black text-white hover:bg-black/90"
                            onClick={(e) => { 
                              e.stopPropagation()
                              fetch(`/api/admin/submissions/${submission._id}/send-email`, { method: 'POST' }) 
                            }}
                          >
                            <Mail className="w-4 h-4 mr-1" />
                            Email
                          </Button>
                        </div>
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


