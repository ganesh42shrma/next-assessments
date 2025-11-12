'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ThemeToggle'
import CurvedLoop from '@/components/CurvedLoop'
import { ChevronDown } from 'lucide-react'
import FeatureCardsStack from '@/components/FeatureCardsStack'
import CircularText from '@/components/CircularText'
import ScheduleDemoModal from '@/components/ScheduleDemoModal'

export default function HomePage() {
  const router = useRouter()
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false)

  useEffect(() => {
    // Scroll to top on page load/refresh
    if (typeof window !== 'undefined') {
      // Disable scroll restoration
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual'
      }
      // Scroll to top immediately
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
    
    // Check if user is already authenticated and redirect
    const checkAuth = async () => {
      const session = await getSession()
      if (session?.user) {
        const role = (session.user as any).role
        if (role === 'superadmin') {
          router.replace('/superadmin/dashboard')
        } else if (role === 'admin') {
          router.replace('/admin/dashboard')
        } else if (role === 'hr') {
          router.replace('/hr/dashboard')
        } else {
          router.replace('/user/dashboard')
        }
      }
    }
    
    checkAuth()
  }, [router])
  return (
    <div className="relative w-full h-screen overflow-y-scroll overflow-x-hidden snap-y snap-mandatory scrollbar-hidden bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900 text-foreground">
      <div className="relative z-10 flex flex-col">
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

      {/* Hero Section */}
        <section className="min-h-screen flex flex-col justify-center items-center snap-start snap-always py-20 relative overflow-hidden">
          <div className="container mx-auto px-4 text-center sm:px-6 relative z-10">
            {/* Heading and Subheading - Centered */}
            <div className="mb-8">
              <motion.div 
                className="flex items-center justify-center gap-3 mb-6"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0 }}
              >
                <div className="relative h-10 w-10 sm:h-12 sm:w-12">
                  <Image
                    src="/favicon.ico"
                    alt="MachineHack favicon"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <h1 className="text-4xl font-bold text-foreground sm:text-5xl">
            MachineHack Enterprise
          </h1>
              </motion.div>
              <motion.p 
                className="text-lg text-muted-foreground max-w-3xl mx-auto sm:text-xl"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
            Create, distribute, and grade assessments with advanced AI evaluation, 
            code execution, and comprehensive feedback systems.
              </motion.p>
            </div>

            {/* CTAs - Centered */}
            <motion.div 
              className="flex flex-col gap-4 justify-center sm:flex-row"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90" asChild>
              <Link href="/login">Start Assessing</Link>
            </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.6 }}
              >
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-border hover:bg-muted"
                  onClick={(e) => {
                    e.preventDefault()
                    const featuresSection = document.getElementById('features')
                    const scrollContainer = document.querySelector('.overflow-y-scroll')
                    if (featuresSection && scrollContainer) {
                      // Temporarily disable scroll snap for smooth scrolling
                      scrollContainer.classList.remove('snap-y', 'snap-mandatory')
                      featuresSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      // Re-enable scroll snap after scroll completes
                      setTimeout(() => {
                        scrollContainer.classList.add('snap-y', 'snap-mandatory')
                      }, 1000)
                    }
                  }}
                >
                  Learn More
            </Button>
              </motion.div>
            </motion.div>

            {/* CurvedLoop at bottom */}
            <motion.div 
              className="relative w-full mt-[1px]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
            >
              <div className="[&_.curved-loop-jacket]:min-h-0 [&_.curved-loop-jacket]:!h-[400px] [&_.curved-loop-jacket]:overflow-hidden [&_.curved-loop-svg]:text-xl sm:[&_.curved-loop-svg]:text-2xl [&_.curved-loop-svg]:!h-[400px] [&_.curved-loop-svg]:!aspect-auto">
                <CurvedLoop 
                  marqueeText="AI-Powered Assessments ✦ Code Execution ✦ Advanced Grading ✦ Comprehensive Feedback ✦"
                  speed={2}
                  curveAmount={300}
                  direction="left"
                  interactive={true}
                  className="text-primary fill-primary"
                />
              </div>
            </motion.div>
          </div>
          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
            <ChevronDown className="w-6 h-6 text-foreground/60" />
            <ChevronDown className="w-6 h-6 text-foreground/40 -mt-4" />
        </div>
      </section>

      {/* Features Section */}
        <section id="features" className="min-h-screen flex flex-col justify-center snap-start snap-always py-20 bg-card/50 overflow-x-hidden relative">
          <div className="container mx-auto px-4 sm:px-6 w-full">
            <motion.div 
              className="text-center mb-16"
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: 0 }}
            >
              <motion.h2 
                className="text-3xl font-bold text-foreground mb-4"
                initial={{ opacity: 0, y: -10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                Powerful Features
              </motion.h2>
              <motion.p 
                className="text-lg text-muted-foreground max-w-2xl mx-auto"
                initial={{ opacity: 0, y: -10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
              Everything you need to create comprehensive assessments and evaluate candidates effectively.
              </motion.p>
            </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center w-full">
            {/* GIF on the left */}
            <motion.div 
              className="flex justify-center lg:justify-start items-center w-full overflow-hidden"
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              <div className="relative w-full max-w-lg aspect-square">
                <Image
                  src="/For-Side.gif"
                  alt="MachineHack Features"
                  fill
                  className="object-contain"
                  unoptimized
                />
                </div>
            </motion.div>

            {/* Cards on the right */}
            <motion.div 
              className="flex justify-center items-end w-full pb-8" 
              style={{ minHeight: '600px', position: 'relative' }}
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <FeatureCardsStack />
            </motion.div>
          </div>
        </div>
        {/* Scroll Indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown className="w-6 h-6 text-foreground/60" />
          </motion.div>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
            className="-mt-4"
          >
            <ChevronDown className="w-6 h-6 text-foreground/40" />
          </motion.div>
        </motion.div>
      </section>

      {/* CTA Section */}
        <section className="min-h-screen flex items-center justify-center snap-start snap-always py-20 bg-primary relative">
        <div className="container mx-auto px-4 text-center sm:px-6">
            {/* CircularText - appears first */}
            <motion.div 
              className="mb-4 flex justify-center"
              initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ 
                type: "spring",
                stiffness: 200,
                damping: 15,
                bounce: 0.6,
                duration: 0.8
              }}
            >
              <div className="[&_.circular-text]:!w-[400px] [&_.circular-text]:!h-[400px] [&_.circular-text_span]:!text-4xl">
                <CircularText
                  text="READY*TO*TRANSFORM*YOUR*ASSESSMENT*PROCESS*"
                  onHover="speedUp"
                  spinDuration={20}
                  className="text-primary-foreground"
                />
              </div>
            </motion.div>

            {/* Subheading - appears word by word after CircularText */}
            <motion.p 
              className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ delay: 0.5 }}
            >
              {"Join organizations already using our platform to create better assessments and make data-driven hiring decisions.".split(" ").map((word, index) => (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    delay: 0.6 + index * 0.05,
                    type: "spring",
                    stiffness: 100,
                    damping: 10
                  }}
                  className="inline-block mr-1"
                >
                  {word}
                </motion.span>
              ))}
            </motion.p>

            {/* CTA Buttons - appears last */}
            <motion.div 
              className="flex flex-col gap-4 justify-center sm:flex-row"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ 
                delay: 1.2,
                type: "spring",
                stiffness: 100,
                damping: 12,
                bounce: 0.4
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ 
                  delay: 1.3,
                  type: "spring",
                  stiffness: 150,
                  damping: 10
                }}
              >
                <Button size="lg" variant="secondary" className="bg-background text-foreground hover:bg-background/90" asChild>
              <Link href="/login">Get Started Now</Link>
            </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ 
                  delay: 1.4,
                  type: "spring",
                  stiffness: 150,
                  damping: 10
                }}
              >
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="text-primary-foreground border-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => setIsDemoModalOpen(true)}
                >
                  Schedule Demo
            </Button>
              </motion.div>
            </motion.div>
          </div>
          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
            <ChevronDown className="w-6 h-6 text-primary-foreground/60" />
            <ChevronDown className="w-6 h-6 text-primary-foreground/40 -mt-4" />
        </div>
      </section>

        {/* Schedule Demo Modal */}
        <ScheduleDemoModal open={isDemoModalOpen} onOpenChange={setIsDemoModalOpen} />

      {/* Footer */}
        <footer className="snap-start snap-always border-t border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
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