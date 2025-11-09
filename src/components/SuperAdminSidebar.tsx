'use client'

import { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { LayoutDashboard, Building2, Shield, LogOut, ChevronLeft, ChevronRight, Users } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
 

interface SuperAdminSidebarProps {
  className?: string
  onToggle?: (collapsed: boolean) => void
}

export default function SuperAdminSidebar({ className = '', onToggle }: SuperAdminSidebarProps) {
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
      href: '/superadmin/dashboard',
      icon: LayoutDashboard,
      current: pathname === '/superadmin/dashboard' || false,
    },
    {
      name: 'Organizations',
      href: '/superadmin/organizations',
      icon: Building2,
      current: pathname?.startsWith('/superadmin/organizations') || false,
    },
    {
      name: 'Admins',
      href: '/superadmin/admins',
      icon: Users,
      current: pathname?.startsWith('/superadmin/admins') || false,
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

        {/* Footer */}
        <div className="border-t border-border p-3">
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
