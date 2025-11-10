'use client'

import { useEffect, useRef, useState } from 'react'
import { Bell, Loader2, Check, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface NotificationItem {
  _id: string
  title: string
  body: string
  createdAt: string
  readAt?: string
}

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unread, setUnread] = useState(0)
  const [working, setWorking] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)

  const fetchUnread = async () => {
    try {
      const res = await fetch('/api/notifications?count=true')
      if (res.ok) {
        const data = await res.json()
        setUnread(data.unreadCount || 0)
      }
    } catch {}
  }

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications?read=all&page=1&limit=10')
      const data = await res.json()
      if (res.ok) {
        setItems(data.notifications)
      }
    } finally {
      setLoading(false)
    }
  }

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) {
      load()
    }
  }

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDocClick)
    const timer = setInterval(fetchUnread, 15000)
    fetchUnread()
    return () => {
      document.removeEventListener('click', onDocClick)
      clearInterval(timer)
    }
  }, [])

  const markAll = async () => {
    setWorking(true)
    try {
      await fetch('/api/notifications/mark-all-read', { method: 'POST' })
      await load()
      await fetchUnread()
    } finally {
      setWorking(false)
    }
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={toggle} className="relative p-1.5 rounded-lg hover:bg-muted transition-colors">
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-destructive text-white text-xs rounded-full w-4 h-4 flex items-center justify-center text-[10px]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-md border bg-popover text-popover-foreground shadow-lg z-50">
          <div className="p-3 border-b flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold">Notifications</div>
            <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={markAll} disabled={working}>
              {working ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}Mark all
            </Button>
          </div>
          <div className="max-h-80 overflow-auto">
            {loading ? (
              <div className="p-4 flex items-center gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
            ) : items.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">No notifications.</div>
            ) : (
              items.map((n) => (
                <div key={n._id} className={`px-3 py-2 border-b last:border-b-0 ${n.readAt ? 'bg-muted/50' : 'bg-background'}`}>
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <div className="text-sm font-medium">{n.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">{n.body}</div>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap ml-2">{new Date(n.createdAt).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="p-2 text-xs text-muted-foreground flex items-center justify-end">
            See all <ChevronRight className="w-4 h-4 ml-1" />
          </div>
        </div>
      )}
    </div>
  )
}
