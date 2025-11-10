'use client'

import { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Settings,
  LayoutDashboard,
  ClipboardList,
  FileCheck,
  MessageSquare,
  Ticket,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
 
interface AdminSidebarProps {
  className?: string
  onToggle?: (collapsed: boolean) => void
  onClose?: () => void
  variant?: 'desktop' | 'mobile'
}

export const adminNavigation = [
  {
    name: 'Dashboard',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
    match: (pathname: string | null) => pathname === '/admin/dashboard',
  },
  {
    name: 'Assessments',
    href: '/admin/assignments',
    icon: ClipboardList,
    match: (pathname: string | null) =>
      pathname === '/admin/assignments' || pathname?.startsWith('/admin/assignments') || false,
  },
  {
    name: 'Candidates',
    href: '/admin/candidates',
    icon: Users,
    match: (pathname: string | null) =>
      pathname === '/admin/candidates' || pathname?.startsWith('/admin/candidates') || false,
  },
  {
    name: 'Questions',
    href: '/admin/questions',
    icon: FileText,
    match: (pathname: string | null) =>
      pathname === '/admin/questions' || pathname?.startsWith('/admin/questions/') || false,
  },
  {
    name: 'Submissions',
    href: '/admin/submissions',
    icon: FileCheck,
    match: (pathname: string | null) =>
      pathname === '/admin/submissions' || pathname?.startsWith('/admin/submissions') || false,
  },
  {
    name: 'Prompts',
    href: '/admin/prompts',
    icon: MessageSquare,
    match: (pathname: string | null) =>
      pathname === '/admin/prompts' || pathname?.startsWith('/admin/prompts') || false,
  },
  {
    name: 'Tickets',
    href: '/admin/tickets',
    icon: Ticket,
    match: (pathname: string | null) =>
      pathname === '/admin/tickets' || pathname?.startsWith('/admin/tickets') || false,
  },
  {
    name: 'Settings',
    href: '/admin/settings',
    icon: Settings,
    match: (pathname: string | null) => pathname === '/admin/settings',
  },
] as const

export default function AdminSidebar({
  className = '',
  onToggle,
  onClose,
  variant = 'desktop',
}: AdminSidebarProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  const toggleSidebar = () => {
    if (variant === 'mobile') {
      onClose?.()
      return
    }

    const newState = !isCollapsed
    setIsCollapsed(newState)
    onToggle?.(newState)
  }

  useEffect(() => {
    const seedUrl = (seed: string) => `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(seed)}&size=64`
    const loadAvatar = async () => {
      try {
        const res = await fetch('/api/profile')
        if (res.ok) {
          const data = await res.json()
          if (data?.user?.avatarUrl) {
            setAvatarUrl(data.user.avatarUrl)
            return
          }
        }
      } catch {}
      const seed = session?.user?.email || session?.user?.id || 'user'
      setAvatarUrl(seedUrl(seed as string))
    }
    if (session?.user) {
      loadAvatar()
    }
  }, [session])

  const isMobile = variant === 'mobile'
  const sidebarWidth = isMobile ? 'w-64' : isCollapsed ? 'w-16' : 'w-64'

  return (
    <div 
      className={`fixed inset-y-0 left-0 z-50 shadow-lg transition-transform duration-300 ${sidebarWidth} ${className} bg-card border-r border-border`}
    >
      <div className="flex h-full flex-col">
        {/* Header with toggle button */}
        <div className="flex h-16 items-center px-4 border-b border-border">
          {isMobile ? (
            <>
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src="/favicon.ico" 
                    alt="MachineHack Enterprise" 
                    className="w-8 h-8 object-contain"
                  />
                </div>
                <span className="text-lg font-semibold">MachineHack</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="p-2 hover:bg-muted"
                title="Close sidebar"
              >
                <X className="w-5 h-5" />
              </Button>
            </>
          ) : isCollapsed ? (
            <div className="flex justify-center w-full">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSidebar}
                className="p-2 hover:bg-muted"
                title="Expand sidebar"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src="/favicon.ico" 
                    alt="MachineHack Enterprise" 
                    className="w-8 h-8 object-contain"
                  />
                </div>
                <span className="text-xl font-bold">MachineHack Enterprise</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSidebar}
                className="p-1 hover:bg-muted"
                title="Collapse sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
            </>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
          {adminNavigation.map((item) => {
            const Icon = item.icon
            const current = item.match(pathname || null)
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  current ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                title={!isMobile && isCollapsed ? item.name : undefined}
                onClick={() => {
                  if (isMobile) {
                    onClose?.()
                  }
                }}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {(!isCollapsed || isMobile) && <span>{item.name}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User info */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-md border border-border flex items-center justify-center shrink-0 bg-muted overflow-hidden">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Avatar" className="w-8 h-8 object-cover" />
              ) : (
                <span className="text-sm font-medium text-foreground">
                  {session?.user?.name?.charAt(0)}
                </span>
              )}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {session?.user?.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {session?.user?.email}
                </p>
              </div>
            )}
          </div>
          <Button
            className="w-full"
            variant="outline"
            size="sm"
            onClick={() => signOut({ callbackUrl: '/login' })}
            title={!isMobile && isCollapsed ? 'Sign Out' : undefined}
            onClickCapture={() => {
              if (isMobile) {
                onClose?.()
              }
            }}
          >
            <LogOut className="w-4 h-4" />
            {(!isCollapsed || isMobile) && <span className="ml-2">Sign Out</span>}
          </Button>
        </div>
      </div>
    </div>
  )
}


