import { Suspense } from 'react'
import { LoginCard } from '@/components/auth/LoginCard'
import { ThemeToggle } from '@/components/ThemeToggle'

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background">
          <div className="text-foreground">Loading...</div>
        </div>
      }
    >
      <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900 text-foreground">
        <div className="relative z-10 flex min-h-screen flex-col">
          <header className="w-full border-b border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-center sm:gap-4 sm:px-6 sm:py-8 md:py-10 lg:flex-row lg:items-center lg:justify-between lg:text-left">
              <div className="flex items-start justify-between lg:justify-start lg:flex-col lg:items-start">
                <div className="flex-1">
                  <p className="text-xs uppercase tracking-[0.25em] text-primary sm:text-sm">MachineHack Enterprise</p>
                  <h1 className="mt-2 text-2xl font-bold text-foreground sm:mt-3 sm:text-3xl md:text-4xl">Build, deliver, and evaluate assessments with confidence</h1>
                </div>
                <div className="lg:hidden">
                  <ThemeToggle />
                </div>
              </div>
              <div className="flex items-center justify-between lg:flex-col lg:items-end lg:justify-start">
                <p className="text-sm text-muted-foreground sm:text-base lg:max-w-sm">
                  Streamline hiring and upskilling with AI-enhanced question banks, custom assignments, and live analytics designed for modern talent teams.
                </p>
                <div className="hidden lg:block">
                  <ThemeToggle />
                </div>
              </div>
            </div>
          </header>

          {/* Content grid: image left (md+), form right */}
          <main className="flex flex-1 items-center px-4 pb-8 pt-4 sm:px-6 sm:pb-12 sm:pt-6">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 sm:gap-8 md:grid-cols-2">
              {/* Left visual/image area - visible on tablets and up */}
              <div className="hidden md:block">
                <div className="relative h-[300px] overflow-hidden rounded-xl border border-border bg-muted/50 dark:border-white/10 dark:bg-white/5 sm:h-[360px] lg:h-[420px]">
                  <img
                    src="/For-Side.gif"
                    alt="AI-powered assessment platform"
                    className="absolute inset-0 h-full w-full object-cover opacity-90"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Login form - centered on mobile, right-aligned on larger screens */}
              <div className="flex w-full justify-center md:justify-end">
                <LoginCard />
              </div>
            </div>
          </main>

          <footer className="border-t border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 sm:py-6 sm:text-sm md:flex-row md:items-center md:justify-between md:text-left">
              <span>&copy; {new Date().getFullYear()} MachineHack. All rights reserved.</span>
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4 md:justify-end">
                <a href="/privacy" className="transition-colors hover:text-foreground">Privacy</a>
                <a href="/terms" className="transition-colors hover:text-foreground">Terms</a>
                <a href="mailto:support@machinehack.com" className="transition-colors hover:text-foreground">Support</a>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </Suspense>
  )
}
