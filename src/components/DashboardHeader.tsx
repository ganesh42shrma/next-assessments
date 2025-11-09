import { Button } from '@/components/ui/button'
import { ReactNode } from 'react'
import { Settings, User, Bell } from 'lucide-react'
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
  notificationCount = 0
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
        <div className="flex-1">
          <h1 className="text-xl font-bold">{title}</h1>
          {description && (
            <p className="text-sm mt-0 text-muted-foreground">{description}</p>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {children}
          {action && (
            <Button 
              type="button" 
              variant={getButtonVariant() as any}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
          
          {/* Right side icons */}
          <div className="flex items-center gap-1 ml-4">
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


