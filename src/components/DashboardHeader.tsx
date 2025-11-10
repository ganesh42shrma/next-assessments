import { Button } from '@/components/ui/button'
import { ReactNode } from 'react'
import { Settings, User, Bell, Menu } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'

interface DashboardHeaderProps {
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
    variant?: 'primary' | 'secondary'
  }
  children?: ReactNode
  className?: string
  onSettingsClick?: () => void
  onProfileClick?: () => void
  onNotificationsClick?: () => void
  notificationCount?: number
  onMenuClick?: () => void
}

export default function DashboardHeader({
  title,
  description,
  action,
  children,
  className = '',
  onSettingsClick,
  onProfileClick,
  onNotificationsClick,
  notificationCount = 0,
  onMenuClick,
}: DashboardHeaderProps) {
  const getButtonVariant = () => {
    if (!action) return undefined
    return action.variant === 'secondary' ? 'outline' : 'default'
  }

  return (
    <div 
      className={`sticky top-0 z-50 bg-card border-b px-4 sm:px-6 lg:px-8 h-16 flex items-center shadow-sm transition-shadow duration-200 ${className}`}
    >
      <div className="flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted focus:outline-none focus-visible:ring focus-visible:ring-ring lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold truncate">{title}</h1>
            {description && (
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{description}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
          {children && (
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
              {children}
            </div>
          )}
          {action && (
            <Button
              type="button"
              className="w-full sm:w-auto"
              variant={getButtonVariant() as any}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}

          {/* Right side icons */}
          <div className="flex items-center gap-1 sm:gap-2 ml-0 sm:ml-2">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {/* Notifications */}
            {onNotificationsClick && (
              <button
                type="button"
                onClick={onNotificationsClick}
                className="relative p-1.5 rounded-lg hover:bg-muted transition-colors"
              >
                <Bell className="w-4 h-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-destructive text-white text-xs rounded-full w-4 h-4 flex items-center justify-center text-[10px]">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>
            )}
            
            {/* Settings */}
            {onSettingsClick && (
              <button
                type="button"
                onClick={onSettingsClick}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            
            {/* Profile */}
            {onProfileClick && (
              <button
                type="button"
                onClick={onProfileClick}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors"
              >
                <User className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


