'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import HRSidebar from '@/components/HRSidebar'
import DashboardHeader from '@/components/DashboardHeader'
import NotificationDropdown from '@/components/NotificationDropdown'
import { cn } from '@/lib/utils'

export default function HRLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [unread, setUnread] = useState(0)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    let timer: any
    const fetchUnread = async () => {
      try {
        const res = await fetch('/api/notifications?count=true')
        if (res.ok) {
          const data = await res.json()
          setUnread(data.unreadCount || 0)
        }
      } catch {}
    }
    if (status === 'authenticated') {
      fetchUnread()
      timer = setInterval(fetchUnread, 15000)
    }
    return () => timer && clearInterval(timer)
  }, [status])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && !['admin', 'hr'].includes(session?.user?.role || '')) {
      router.push('/unauthorized')
    }
  }, [status, session, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated' || !['admin', 'hr'].includes(session?.user?.role || '')) {
    return null
  }

  const desktopPadding = sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <HRSidebar onToggle={setSidebarCollapsed} className="hidden lg:block" />

      <HRSidebar
        variant="mobile"
        onClose={() => setMobileSidebarOpen(false)}
        className={cn('lg:hidden', mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full')}
      />

      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className={cn('transition-[padding] duration-300 min-h-screen', desktopPadding)}>
        <DashboardHeader
          title="HR Dashboard"
          description="Manage candidates and submissions"
          onSettingsClick={() => router.push('/hr/settings')}
          onProfileClick={() => router.push('/hr/profile')}
          onMenuClick={() => setMobileSidebarOpen(true)}
        >
          <NotificationDropdown />
        </DashboardHeader>

        <main className="py-6 min-h-[calc(100vh-4rem)] overflow-auto">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
