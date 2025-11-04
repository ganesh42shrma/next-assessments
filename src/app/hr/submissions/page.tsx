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

export default function AllSubmissionsPage() {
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
          if (value !== 'all') searchParams.set('status', value)
        } else if (value && value !== '') {
          searchParams.set(key, value as string)
        }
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  }

  const getScoreColor = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-[var(--warning)]'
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
    <div className="container mx-auto p-6 hr-theme">

      {error && (
        <div className="mb-6 p-4 rounded-md" style={{ backgroundColor: 'var(--hr-peach-light)', borderColor: 'var(--hr-peach-dark)' }}>
          <p className="hr-text-primary">{error}</p>
        </div>
      )}

      <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen} className="mb-6">
        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 hover:bg-transparent">
                <CardTitle className="flex items-center gap-2 hr-text-primary">
                  <Filter className="w-5 h-5" style={{ color: 'var(--hr-text-primary)' }} />
                  Filters
                </CardTitle>
                {filtersOpen ? (
                  <ChevronUp className="w-5 h-5 hr-text-primary" />
                ) : (
                  <ChevronDown className="w-5 h-5 hr-text-primary" />
                )}
              </Button>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block hr-text-primary">Status</label>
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
              <label className="text-sm font-medium mb-1 block hr-text-primary">Assignment</label>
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
              <label className="text-sm font-medium mb-1 block hr-text-primary">Candidate</label>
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
              <label className="text-sm font-medium mb-1 block hr-text-primary">Min Score</label>
              <Input 
                type="number" 
                placeholder="Min score" 
                value={filters.minScore}
                onChange={(e) => handleFilterChange('minScore', e.target.value)} 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block hr-text-primary">Max Score</label>
              <Input 
                type="number" 
                placeholder="Max score" 
                value={filters.maxScore}
                onChange={(e) => handleFilterChange('maxScore', e.target.value)} 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block hr-text-primary">Start Date</label>
              <Input 
                type="date" 
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)} 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block hr-text-primary">End Date</label>
              <Input 
                type="date" 
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)} 
              />
            </div>

            <div className="flex items-end">
              <Button 
                type="button"
                className="hr-btn-secondary w-full"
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

      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="hr-text-primary">Submissions</CardTitle>
              <CardDescription className="hr-text-secondary">All submissions with filters</CardDescription>
            </div>
            {pagination.pages > 1 && (
              <div className="flex items-center gap-2">
                <Button 
                  type="button"
                  className="hr-btn-primary" 
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <span className="px-2 text-sm hr-text-primary whitespace-nowrap">Page {pagination.page} of {pagination.pages}</span>
                <Button 
                  type="button"
                  className="hr-btn-primary" 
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
                <TableRow className="hr-border-primary">
                  <TableHead className="hr-text-primary font-semibold">Candidate</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Assignment</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Score</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Status</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Submitted</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 hr-text-secondary">
                      No submissions found
                    </TableCell>
                  </TableRow>
                ) : (
                  submissions.map((submission, idx) => (
                  <TableRow
                    key={submission._id}
                    className="hr-border-subtle"
                    style={{ backgroundColor: idx % 2 === 0 ? 'var(--hr-header)' : 'var(--hr-header-dark)' }}
                  >
                    <TableCell>
                      <div>
                        <div className="font-medium hr-text-primary">{submission.user.name}</div>
                        <div className="text-sm hr-text-secondary" title={submission.user.email}>
                          {truncateText(submission.user.email, 25)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium hr-text-primary" title={submission.assignment.title}>
                        {truncateText(submission.assignment.title, 20)}
                      </div>
                      <div className="text-sm hr-text-secondary">{submission.assignment.duration} min</div>
                    </TableCell>
                    <TableCell>
                      <div className={`font-bold ${getScoreColor(submission.totalScore, submission.maxTotalScore)}`}>
                        {submission.totalScore}/{submission.maxTotalScore}
                      </div>
                      <div className="text-sm hr-text-secondary">
                        {submission.maxTotalScore > 0
                          ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
                          : 0}%
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className={submission.submittedAt ? 'hr-badge-primary' : 'hr-badge-secondary'}
                      >
                        {submission.submittedAt ? 'Submitted' : 'Draft'}
                      </Badge>
                    </TableCell>
                    <TableCell className="hr-text-primary">
                      {submission.submittedAt ? formatDate(submission.submittedAt) : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button 
                          type="button"
                          className="hr-btn-secondary" 
                          size="sm" 
                          asChild 
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link href={`/hr/submissions/${submission._id}`}>
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Link>
                        </Button>
                        <Button 
                          type="button"
                          className="hr-btn-secondary" 
                          size="sm" 
                          onClick={(e) => { e.stopPropagation(); window.location.href = `/api/hr/submissions/${submission._id}/pdf` }}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          PDF
                        </Button>
                        <Button 
                          type="button"
                          className="hr-btn-secondary" 
                          size="sm" 
                          onClick={(e) => { e.stopPropagation(); fetch(`/api/hr/submissions/${submission._id}/send-email`, { method: 'POST' }) }}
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

          {/* Pagination moved to header */}
        </CardContent>
      </Card>
    </div>
  )
}


