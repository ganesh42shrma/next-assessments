'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Check } from 'lucide-react'

interface Notification {
  _id: string
  title: string
  body: string
  type: string
  createdAt: string
  readAt?: string
}

export default function HRNotificationsPage() {
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications?read=all&page=1&limit=20')
      const data = await res.json()
      if (res.ok) setItems(data.notifications)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const markAll = async () => {
    setWorking(true)
    try {
      await fetch('/api/notifications/mark-all-read', { method: 'POST' })
      await load()
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Notifications</CardTitle>
          <Button onClick={markAll} variant="outline" size="sm" disabled={working}>
            {working ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}Mark all as read
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
          ) : (
            <div className="space-y-3">
              {items.map(n => (
                <div key={n._id} className={`p-3 rounded-md border ${n.readAt ? 'bg-muted' : 'bg-background'}`}>
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">{n.body}</div>
                  {!n.readAt && <Badge className="mt-2">Unread</Badge>}
                </div>
              ))}
              {items.length === 0 && <div className="text-sm text-muted-foreground">No notifications.</div>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}






