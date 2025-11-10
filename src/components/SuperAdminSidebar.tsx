'use client'

import { useEffect, useState } from 'react'
import { signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  Building2,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Users,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface SuperAdminSidebarProps {
  className?: string
  onToggle?: (collapsed: boolean) => void
  onClose?: () => void
  variant?: 'desktop' | 'mobile'
}

export const superAdminNavigation = [
  {
    name: 'Dashboard',
    href: '/superadmin/dashboard',
    icon: LayoutDashboard,
    match: (pathname: string | null) => pathname === '/superadmin/dashboard',
  },
  {
    name: 'Organizations',
    href: '/superadmin/organizations',
    icon: Building2,
    match: (pathname: string | null) => pathname?.startsWith('/superadmin/organizations') || false,
  },
  {
    name: 'Admins',
    href: '/superadmin/admins',
    icon: Users,
    match: (pathname: string | null) => pathname?.startsWith('/superadmin/admins') || false,
  },
] as const

export default function SuperAdminSidebar({
  className = '',
  onToggle,
  onClose,
  variant = 'desktop',
}: SuperAdminSidebarProps) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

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
    if (variant === 'mobile') {
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        setIsCollapsed(false)
      }, 0)
    }
  }, [variant])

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
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted">
                  <Shield className="w-5 h-5 text-foreground" />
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
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted">
                  <Shield className="w-5 h-5 text-foreground" />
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
          {superAdminNavigation.map((item) => {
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

        {/* Footer */}
        <div className="border-t border-border p-3">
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
