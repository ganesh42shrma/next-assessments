'use client'

import type { LucideIcon } from 'lucide-react'
import { CreditCard, XCircle, RefreshCw, AlertTriangle, Calendar, User, Shield } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { motion } from 'framer-motion'

const PolicySection = ({ 
  title, 
  children, 
  icon: Icon 
}: { 
  title: string
  children: React.ReactNode
  icon: LucideIcon
}) => (
  <Card className="border-border bg-card">
    <CardHeader>
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <CardTitle className="text-foreground text-xl">{title}</CardTitle>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      {children}
    </CardContent>
  </Card>
)

export default function CancellationRefundPageContent() {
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

        {/* Hero Section */}
        <section className="py-20 pt-24 pb-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-4xl mx-auto text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="inline-flex items-center gap-2 mb-6"
              >
                <Badge className="bg-primary/10 text-primary border-primary/30 px-4 py-2 text-sm font-medium">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Billing & Subscription
                </Badge>
              </motion.div>
              
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6"
              >
                <span className="text-foreground">Cancellation &</span>
                <br />
                <span className="text-primary">Refund Policy</span>
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed"
              >
                Understand our subscription fees, cancellation procedures, and refund policies. 
                We&apos;re committed to transparency in all our billing practices.
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="flex flex-wrap justify-center gap-4 mt-8"
              >
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm">Last updated: January 2024</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Shield className="w-4 h-4" />
                  <span className="text-sm">Transparent Billing</span>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Policy Content */}
        <section className="py-20 pb-24">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Important Notice */}
              <div className="p-6 border border-primary/30 bg-primary/5 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-primary mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-foreground font-semibold mb-2">Important Notice</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      Please read this policy carefully to understand your subscription terms, cancellation rights, and refund eligibility. 
                      By subscribing to our services, you agree to these terms.
                    </p>
                  </div>
                </div>
              </div>

              {/* Subscription Fees */}
              <PolicySection title="Subscription Fees" icon={CreditCard}>
                <div className="space-y-6">
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Automatic Billing</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Credit card holder&apos;s account is automatically charged on the same date as the original transaction date on each corresponding month 
                      or on the final date of month if no corresponding date (January 31, 2020 subscription renews on February 28, 2020).
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Special Offers</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Discounts, rebates or other special offers are only valid for the initial term; subscriptions renew at the then-current full subscription rates.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Payment Issues</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      MachineHack may terminate the subscription and these terms if it is unable to renew the subscription based on inaccurate or outdated credit card information.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Access Rights</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Right of access granted under these Terms is effective only upon payment of the subscription fees.
                    </p>
                  </div>
                </div>
              </PolicySection>

              {/* Cancelling Account */}
              <PolicySection title="Cancelling Account" icon={XCircle}>
                <div className="space-y-6">
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">How to Cancel</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      You can cancel your subscription from your account profile page. The only valid method for canceling your Plan is via the cancellation 
                      link provided on your user &quot;dashboard&quot; page, accessible after logging in to the MachineHack Website.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Cancellation Methods</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Requests to cancel by e-mail or phone are not considered, and do not accomplish, cancellation. 
                      You must use the official cancellation link in your dashboard.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Access After Cancellation</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Once you cancel your membership subscription, you will not lose access immediately. Your membership will continue through the end of your current charge cycle.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Example Timeline</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      For example: If your credit card is charged on the 10th of the month and you cancel on April 25th, 
                      you will not lose access until the May 10th.
                    </p>
                  </div>
                </div>
              </PolicySection>

              {/* Refunds */}
              <PolicySection title="Refunds" icon={RefreshCw}>
                <div className="space-y-4">
                  <div className="p-4 border border-primary/20 bg-primary/5 rounded-lg">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="text-foreground font-semibold mb-2">Refund Policy</h4>
                        <p className="text-muted-foreground leading-relaxed">
                          Subscription fees are non-refundable; except that you may cancel the renewed subscription.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">What This Means</h4>
                    <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                      <li>Paid subscription fees are generally not refundable</li>
                      <li>You can cancel future renewals to avoid additional charges</li>
                      <li>You retain access until the end of your paid period</li>
                      <li>Special circumstances may be reviewed on a case-by-case basis</li>
                    </ul>
                  </div>
                </div>
              </PolicySection>

              {/* Account Management */}
              <PolicySection title="Account Management" icon={User}>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Managing Your Subscription</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      You can manage your subscription, update payment methods, and view billing history through your account dashboard. 
                      We recommend keeping your payment information up to date to avoid service interruptions.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Payment Method Updates</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      If your payment method expires or becomes invalid, please update it promptly to ensure uninterrupted service. 
                      We&apos;ll notify you if there are any issues with your payment method.
                    </p>
                  </div>
                </div>
              </PolicySection>

              {/* Contact Information */}
              <PolicySection title="Need Help?" icon={Shield}>
                <div className="space-y-6">
                  <p className="text-muted-foreground leading-relaxed">
                    If you have questions about your subscription, cancellation, or refund, please contact our support team:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-4 border border-border bg-card rounded-lg">
                      <CreditCard className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-foreground font-medium">Billing Support</p>
                        <a 
                          href="mailto:billing@machinehack.com" 
                          className="text-primary hover:text-primary/80 transition-colors"
                        >
                          billing@machinehack.com
                        </a>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-4 border border-border bg-card rounded-lg">
                      <User className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-foreground font-medium">General Support</p>
                        <a 
                          href="http://machinehack.com/contact" 
                          className="text-primary hover:text-primary/80 transition-colors"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          MachineHack.com/contact
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border border-primary/20 bg-primary/5 rounded-lg">
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      <strong>Note:</strong> For account cancellation, please use the cancellation link in your dashboard. 
                      Email and phone requests for cancellation will not be processed.
                    </p>
                  </div>
                </div>
              </PolicySection>

              {/* Last Updated */}
              <div className="text-center pt-8">
                <Separator className="mb-8" />
                <p className="text-muted-foreground text-sm">
                  Last updated: January 2024 | Version 1.0
                </p>
              </div>
            </div>
          </div>
        </section>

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

