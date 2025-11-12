import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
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
      <div className="relative min-h-screen w-full overflow-y-scroll overflow-x-hidden scrollbar-hidden bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900 text-foreground">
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

          <footer className="mt-auto border-t border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
            <div className="container mx-auto px-4 sm:px-6 py-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="relative h-8 w-8">
                      <Image
                        src="/favicon.ico"
                        alt="MachineHack favicon"
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="relative h-8 w-32">
                      <Image
                        src="/MachineHackByAIMDark.svg"
                        alt="MachineHack logo"
                        fill
                        className="object-contain dark:invert-0 invert"
                      />
                    </div>
                  </div>
                  <p className="text-muted-foreground">
                    AI-powered assessment platform for modern organizations.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-4 text-foreground">Products by AIM</h4>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>
                      <Link 
                        href="https://machinehack.com/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors"
                      >
                        MachineHack
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="https://datalyze.machinehack.com/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors"
                      >
                        Datalyze
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="https://analyticsindiamag.com/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors"
                      >
                        Analytics India Magazine
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="https://adasci.org/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors"
                      >
                        ADaSCi
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-4 text-foreground">Company</h4>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>
                      <Link 
                        href="/about" 
                        className="hover:text-foreground transition-colors"
                      >
                        About Us
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="/terms" 
                        className="hover:text-foreground transition-colors"
                      >
                        Terms & Conditions
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="/privacy" 
                        className="hover:text-foreground transition-colors"
                      >
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link 
                        href="/cancellation-refund" 
                        className="hover:text-foreground transition-colors"
                      >
                        Cancellation & Refund
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="border-t border-border mt-8 pt-8 text-center text-muted-foreground">
                <p>&copy; {new Date().getFullYear()} MachineHack Enterprise. All rights reserved.</p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </Suspense>
  )
}
