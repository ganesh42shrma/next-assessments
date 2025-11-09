'use client'

import { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { FileText, Users, LogOut, ChevronLeft, ChevronRight, Settings, LayoutDashboard, ClipboardList, FileCheck , MessageSquare, Ticket } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
 

interface AdminSidebarProps {
  className?: string
  onToggle?: (collapsed: boolean) => void
}

export default function AdminSidebar({ className = '', onToggle }: AdminSidebarProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  const toggleSidebar = () => {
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

  const navigation = [
    {
      name: 'Dashboard',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      current: pathname === '/admin/dashboard' || false,
    },
    {
      name: 'Assessments',
      href: '/admin/assignments',
      icon: ClipboardList,
      current: pathname === '/admin/assignments' || pathname?.startsWith('/admin/assignments') || false,
    },
    {
      name: 'Candidates',
      href: '/admin/candidates',
      icon: Users,
      current: pathname === '/admin/candidates' || pathname?.startsWith('/admin/candidates') || false,
    },
    {
      name: 'Questions',
      href: '/admin/questions',
      icon: FileText,
      current: pathname === '/admin/questions' || pathname?.startsWith('/admin/questions/') || false,
    },
    {
      name: 'Submissions',
      href: '/admin/submissions',
      icon: FileCheck,
      current: pathname === '/admin/submissions' || pathname?.startsWith('/admin/submissions') || false,
    },
    {
      name: 'Prompts',
      href: '/admin/prompts',
      icon: MessageSquare,
      current: pathname === '/admin/prompts' || pathname?.startsWith('/admin/prompts') || false,
    },
    {
      name: 'Tickets',
      href: '/admin/tickets',
      icon: Ticket,
      current: pathname === '/admin/tickets' || pathname?.startsWith('/admin/tickets') || false,
    },
    {
      name: 'Settings',
      href: '/admin/settings',
      icon: Settings,
      current: pathname === '/admin/settings',
    },
  ]

  return (
    <div 
      className={`fixed inset-y-0 left-0 z-50 shadow-lg transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'} ${className} bg-card border-r border-border`}
    >
      <div className="flex h-full flex-col">
        {/* Header with toggle button */}
        <div className="flex h-16 items-center px-4 border-b border-border">
          {isCollapsed ? (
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
        <nav className="flex-1 px-3 py-6 space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  item.current ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!isCollapsed && <span>{item.name}</span>}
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
            title={isCollapsed ? 'Sign Out' : undefined}
          >
            <LogOut className="w-4 h-4" />
            {!isCollapsed && <span className="ml-2">Sign Out</span>}
          </Button>
        </div>
      </div>
    </div>
  )
}


