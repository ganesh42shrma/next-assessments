'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Bug, Lightbulb, Wrench, User, CreditCard, HelpCircle, Filter, RefreshCw, Plus } from 'lucide-react'
import { toast } from 'sonner'
import RaiseTicketModal from '@/components/RaiseTicketModal'
import UpdateTicketModal from '@/components/UpdateTicketModal'

const TICKET_TYPE_ICONS = {
  bug: Bug,
  feature_request: Lightbulb,
  technical_issue: Wrench,
  account_issue: User,
  billing: CreditCard,
  other: HelpCircle,
}

const TICKET_TYPE_LABELS = {
  bug: 'Bug Report',
  feature_request: 'Feature Request',
  technical_issue: 'Technical Issue',
  account_issue: 'Account Issue',
  billing: 'Billing Inquiry',
  other: 'Other',
}

const STATUS_COLORS = {
  open: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800',
  in_progress: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800',
  resolved: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800',
  closed: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700',
}

const PRIORITY_COLORS = {
  low: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
  medium: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200',
  high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200',
  urgent: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200',
}

interface Ticket {
  _id: string
  title: string
  type: string
  description: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  createdBy: {
    _id: string
    name: string
    email: string
  }
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  resolution?: string
}

export default function AdminTicketsPage() {
  const { data: session, status } = useSession()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [updateModalOpen, setUpdateModalOpen] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  
  const isSuperAdmin = session?.user?.role === 'superadmin'

  const loadTickets = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') {
        params.append('status', statusFilter)
      }
      if (typeFilter !== 'all') {
        params.append('type', typeFilter)
      }

      const res = await fetch(`/api/tickets?${params.toString()}`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load tickets')
      }

      setTickets(data.tickets || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load tickets')
      toast.error(err.message || 'Failed to load tickets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'authenticated') {
      loadTickets()
    }
  }, [status, statusFilter, typeFilter])

  const handleUpdateTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket)
    setUpdateModalOpen(true)
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  const filteredTickets = tickets.filter((ticket) => {
    if (statusFilter !== 'all' && ticket.status !== statusFilter) return false
    if (typeFilter !== 'all' && ticket.type !== typeFilter) return false
    return true
  })

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'open').length,
    in_progress: tickets.filter(t => t.status === 'in_progress').length,
    resolved: tickets.filter(t => t.status === 'resolved').length,
    closed: tickets.filter(t => t.status === 'closed').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Tickets Management</h1>
          <p className="text-muted-foreground mt-1">
            {isSuperAdmin 
              ? 'View and manage all support tickets across organizations' 
              : 'View and track support tickets'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadTickets} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setIsModalOpen(true)} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Raise a Ticket
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">Total Tickets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.open}</div>
            <p className="text-xs text-muted-foreground mt-1">Open</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.in_progress}</div>
            <p className="text-xs text-muted-foreground mt-1">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.resolved}</div>
            <p className="text-xs text-muted-foreground mt-1">Resolved</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">{stats.closed}</div>
            <p className="text-xs text-muted-foreground mt-1">Closed</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="bug">Bug Report</SelectItem>
                  <SelectItem value="feature_request">Feature Request</SelectItem>
                  <SelectItem value="technical_issue">Technical Issue</SelectItem>
                  <SelectItem value="account_issue">Account Issue</SelectItem>
                  <SelectItem value="billing">Billing Inquiry</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      <div className="space-y-4">
        {filteredTickets.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              No tickets found
            </CardContent>
          </Card>
        ) : (
          filteredTickets.map((ticket) => {
            const Icon = TICKET_TYPE_ICONS[ticket.type as keyof typeof TICKET_TYPE_ICONS] || HelpCircle
            return (
              <Card key={ticket._id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-5 h-5 text-muted-foreground" />
                        <CardTitle className="text-lg">{ticket.title}</CardTitle>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge className={STATUS_COLORS[ticket.status]}>
                          {ticket.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <Badge className={PRIORITY_COLORS[ticket.priority]}>
                          {ticket.priority.toUpperCase()} Priority
                        </Badge>
                        <Badge variant="outline">
                          {TICKET_TYPE_LABELS[ticket.type as keyof typeof TICKET_TYPE_LABELS] || ticket.type}
                        </Badge>
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateTicket(ticket)}
                        >
                          Update Ticket
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Description</p>
                      <p className="text-sm whitespace-pre-wrap">{ticket.description}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-border">
                      <div>
                        <p className="text-xs text-muted-foreground">Created by</p>
                        <p className="text-sm font-medium">{ticket.createdBy.name}</p>
                        <p className="text-xs text-muted-foreground">{ticket.createdBy.email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Created at</p>
                        <p className="text-sm font-medium">
                          {new Date(ticket.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {ticket.resolvedAt && (
                        <div>
                          <p className="text-xs text-muted-foreground">Resolved at</p>
                          <p className="text-sm font-medium">
                            {new Date(ticket.resolvedAt).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </div>
                    {ticket.resolution && (
                      <div className="pt-3 border-t border-border">
                        <p className="text-sm font-medium text-muted-foreground mb-1">Resolution</p>
                        <p className="text-sm whitespace-pre-wrap">{ticket.resolution}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      <RaiseTicketModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSuccess={loadTickets}
      />

      {selectedTicket && (
        <UpdateTicketModal
          open={updateModalOpen}
          onOpenChange={setUpdateModalOpen}
          ticketId={selectedTicket._id}
          currentStatus={selectedTicket.status}
          currentResolution={selectedTicket.resolution}
          onSuccess={loadTickets}
        />
      )}
    </div>
  )
}

