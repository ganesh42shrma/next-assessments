'use client'

import { CtaSection } from '@/components/about/CtaSection'
import { DevelopersSection } from '@/components/about/DevelopersSection'
import { HeroSection } from '@/components/about/HeroSection'
import { MetricsSection } from '@/components/about/MetricsSection'
import { SolutionsSection } from '@/components/about/SolutionsSection'
import { TestimonialsSection } from '@/components/about/TestimonialsSection'
import Breadcrumb from '@/components/common/breadcrumb'
import { useIntersectionObserver } from '@/hooks/use-intersection-observer'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'

export default function AboutPage() {
  const { ref: heroRef, hasIntersected: heroIntersected } = useIntersectionObserver({ threshold: 0.3 })
  const { ref: metricsRef, hasIntersected: metricsIntersected } = useIntersectionObserver({ threshold: 0.3 })
  const { ref: solutionsRef, hasIntersected: solutionsIntersected } = useIntersectionObserver({ threshold: 0.3 })

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900 text-foreground">
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="w-full border-b border-border bg-background/80 dark:bg-black/40 backdrop-blur-md sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
              <div className="flex items-center gap-3">
                <Link href="/" className="relative h-8 w-32 sm:h-10 sm:w-40">
                  <Image
                    src="/MachineHackByAIMDark.svg"
                    alt="MachineHack logo"
                    fill
                    className="object-contain dark:invert-0 invert"
                    priority
                  />
                </Link>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <Button variant="outline" className="w-full sm:w-auto border-border hover:bg-muted" asChild>
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90" asChild>
                    <Link href="/login">Get Started</Link>
                  </Button>
                </div>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>

        {/* Breadcrumb */}
        <div className="container mx-auto px-4 py-6">
          <Breadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'About', href: '/about', current: true },
            ]}
          />
        </div>

        <div className="flex-1">
          <HeroSection heroRef={heroRef as React.RefObject<HTMLDivElement>} heroIntersected={heroIntersected} />
          <SolutionsSection solutionsRef={solutionsRef as React.RefObject<HTMLElement>} solutionsIntersected={solutionsIntersected} />
          <MetricsSection metricsRef={metricsRef as React.RefObject<HTMLElement>} metricsIntersected={metricsIntersected} />
          <TestimonialsSection />
          <DevelopersSection />
          <CtaSection />
        </div>

        {/* Footer */}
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
  )
}
