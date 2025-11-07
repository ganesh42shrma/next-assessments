import { Suspense } from 'react'
import { LoginCard } from '@/components/auth/LoginCard'

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-black via-neutral-950 to-neutral-900">
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-black via-neutral-950 to-neutral-900 text-white">
        <div className="relative z-10 flex min-h-screen flex-col">
          <header className="w-full border-b border-white/10 bg-black/40 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-10 text-center lg:flex-row lg:items-center lg:justify-between lg:text-left">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-emerald-400">MachineHack Enterprise</p>
                <h1 className="mt-3 text-3xl font-bold text-white md:text-4xl">Build, deliver, and evaluate assessments with confidence</h1>
              </div>
              <p className="text-base text-slate-200 lg:max-w-sm">
                Streamline hiring and upskilling with AI-enhanced question banks, custom assignments, and live analytics designed for modern talent teams.
              </p>
            </div>
          </header>

          {/* Content grid: image left (lg+), form right */}
          <main className="flex flex-1 items-center px-6 pb-12 pt-6">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-2">
              {/* Left visual/image area */}
              <div className="hidden lg:block">
                <div className="relative h-[420px] overflow-hidden rounded-xl border border-white/10 bg-white/5">
                  <img
                    src="/For-Side.gif"
                    alt="AI-powered assessment platform"
                    className="absolute inset-0 h-full w-full object-cover opacity-90"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Right: login form pushed to the right */}
              <div className="flex w-full justify-end">
                <LoginCard />
              </div>
            </div>
          </main>

          <footer className="border-t border-white/10 bg-black/40 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-6 text-center text-sm text-slate-300 md:flex-row md:items-center md:justify-between md:text-left">
              <span>&copy; {new Date().getFullYear()} MachineHack. All rights reserved.</span>
              <div className="flex flex-wrap justify-center gap-4 md:justify-end">
                <a href="/privacy" className="transition-colors hover:text-white">Privacy</a>
                <a href="/terms" className="transition-colors hover:text-white">Terms</a>
                <a href="mailto:support@machinehack.com" className="transition-colors hover:text-white">Support</a>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </Suspense>
  )
}
