'use client'

import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { BarChart3, Users, UserCheck, LogOut, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
 

interface HRSidebarProps {
  className?: string
  onToggle?: (collapsed: boolean) => void
}

export default function HRSidebar({ className = '', onToggle }: HRSidebarProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  const toggleSidebar = () => {
    const newState = !isCollapsed
    setIsCollapsed(newState)
    onToggle?.(newState)
  }

  const navigation = [
    {
      name: 'Dashboard',
      href: '/hr/dashboard',
      icon: BarChart3,
      current: pathname === '/hr/dashboard',
    },
    {
      name: 'Candidates',
      href: '/hr/candidates',
      icon: UserCheck,
      current: pathname?.startsWith('/hr/candidates') || false,
    },
    {
      name: 'Submissions',
      href: '/hr/submissions',
      icon: Users,
      current: pathname?.startsWith('/hr/submissions') || false,
    },
  ]


  return (
    <div 
      className={`fixed inset-y-0 left-0 z-50 shadow-lg transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'} ${className} bg-background`}
    >
      <div className="flex h-full flex-col">
        {/* Header with toggle button */}
        <div className="flex h-16 items-center px-4 border-b border-border">
          {isCollapsed ? (
            // When collapsed, show only the toggle button centered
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
            // When expanded, show logo and toggle button
            <>
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted">
                  <BarChart3 className="w-5 h-5 text-foreground" />
                </div>
                <span className="text-xl font-bold">HR Dashboard</span>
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
                  item.current ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted'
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
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-muted">
              <span className="text-sm font-medium text-foreground">
                {session?.user?.name?.charAt(0)}
              </span>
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
