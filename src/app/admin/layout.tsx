'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import DashboardHeader from '@/components/DashboardHeader'
import NotificationDropdown from '@/components/NotificationDropdown'
import AdminSidebar from '@/components/AdminSidebar'
import { cn } from '@/lib/utils'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && session?.user?.role !== 'admin') {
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

  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return null
  }

  const desktopPadding = sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AdminSidebar onToggle={setSidebarCollapsed} className="hidden lg:block" />

      <AdminSidebar
        variant="mobile"
        onClose={() => setMobileSidebarOpen(false)}
        className={cn(
          'lg:hidden',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      />

      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className={cn('min-h-screen transition-[padding] duration-300', desktopPadding)}>
        <DashboardHeader
          title="Admin Dashboard"
          description="Manage questions and assignments"
          onSettingsClick={() => router.push('/admin/settings')}
          onProfileClick={() => router.push('/admin/profile')}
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
