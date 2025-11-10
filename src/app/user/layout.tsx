'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { FileText, Loader2, Menu } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import UserSidebar from '@/components/UserSidebar'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'

export default function UserLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && session?.user?.role !== 'user') {
      router.push('/unauthorized')
    }
  }, [status, session, router])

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

  if (status === 'unauthenticated' || session?.user?.role !== 'user') {
    return null
  }

  const navigation = [
    {
      name: 'My Assessments',
      href: '/user/dashboard',
      icon: FileText,
      current: pathname === '/user/dashboard',
    },
  ]

  const desktopPadding = sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <UserSidebar onToggle={setSidebarCollapsed} className="hidden lg:block" />

      <UserSidebar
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
        <header className="sticky top-0 z-50 bg-card border-b">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted focus:outline-none focus-visible:ring focus-visible:ring-ring lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/favicon.ico"
                      alt="MachineHack Enterprise"
                      className="w-8 h-8 object-contain"
                    />
                  </div>
                  <span className="text-lg sm:text-xl font-bold truncate">MachineHack Enterprise</span>
                </div>
              </div>

              <nav className="hidden md:flex items-center gap-2">
                {navigation.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        item.current ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted'
                      }`}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  )
                })}
              </nav>

              <div className="flex items-center gap-2 sm:gap-3">
                <ThemeToggle />
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-muted overflow-hidden">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="Avatar" className="w-8 h-8 object-cover" />
                    ) : (
                      <span className="text-sm font-medium">
                        {session?.user?.name?.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-medium truncate">
                      {session?.user?.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {session?.user?.email}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="py-6 min-h-[calc(100vh-4rem)] overflow-auto">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
