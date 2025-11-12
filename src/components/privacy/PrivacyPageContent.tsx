'use client'

import type { LucideIcon } from 'lucide-react'
import { Shield, Eye, Lock, Users, Globe, Mail } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { motion } from 'framer-motion'

const PrivacySection = ({ 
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

export default function PrivacyPageContent() {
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
                  <Shield className="w-4 h-4 mr-2" />
                  Privacy & Data Protection
                </Badge>
              </motion.div>
              
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6"
              >
                <span className="text-foreground">Privacy</span>
                <br />
                <span className="text-primary">Policy</span>
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed"
              >
                Welcome to MachineHack. We are committed to protecting your privacy and ensuring the security of your personal information. 
                This policy explains how we collect, use, and safeguard your data.
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="flex flex-wrap justify-center gap-4 mt-8"
              >
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Eye className="w-4 h-4" />
                  <span className="text-sm">Last updated: January 2024</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Lock className="w-4 h-4" />
                  <span className="text-sm">GDPR Compliant</span>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Privacy Policy Content */}
        <section className="py-20 pb-24">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Introduction */}
              <PrivacySection title="Introduction" icon={Shield}>
                <div className="prose prose-invert max-w-none">
                  <p className="text-muted-foreground leading-relaxed">
                    Welcome, and thank you for your interest in MachineHack Inc. (&quot;MachineHack&quot;), and the Services (including the Website and everything provided through it), 
                    as described in the MachineHack terms and conditions. This Privacy Policy is incorporated into and is a part of the Terms. 
                    Capitalized terms used, but not defined in this policy have the meanings given to them elsewhere in the Terms.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    Please read this Privacy Policy carefully, as it describes what information we gather from you, and how we use and disclose that information. 
                    By clicking &quot;accept&quot; or &quot;get started&quot; in connection with the Terms and/or by accessing or using the Services, 
                    you expressly consent to the information handling practices described in this policy.
                  </p>
                </div>
              </PrivacySection>

              {/* Information We Collect */}
              <PrivacySection title="Information We Collect" icon={Eye}>
                <div className="space-y-6">
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Member-Provided Information</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      You may provide to MachineHack what is generally called &quot;personally identifiable&quot; information (such as your name, email address, 
                      postal mailing address, home/mobile telephone number) when using the Services, such as when you register for the Member Account, 
                      and when you submit Entries.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Cookies Information</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      When you use the Services, we may send one or more cookies to your computer. MachineHack may use both session cookies and persistent cookies. 
                      Please note that if you delete, or choose not to accept, cookies from the Services, you may not be able to utilize the features of the Services to their fullest potential.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Automatically Collected Information</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      We may automatically collect certain information using technologies like &quot;clear gifs&quot; or &quot;web beacons.&quot; 
                      This may include IP address, browser type, visited pages, and timestamps.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-foreground font-semibold mb-3">Linked Website Information</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      If you link a third-party account (e.g., Facebook or LinkedIn), we may access and collect any information 
                      you&apos;ve made available through those accounts.
                    </p>
                  </div>
                </div>
              </PrivacySection>

              {/* How We Use Information */}
              <PrivacySection title="How We Use Information" icon={Users}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    We use your information to operate, maintain, enhance, and provide all Services. We may contact you regarding entries, awards, support, 
                    IP issues, or postings. We also use the information to understand trends, improve the Services, personalize your experience, 
                    and track competition activity.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    We may send you service-related messages, promotional messages, or messages on behalf of other users. You can opt out of these communications.
                  </p>
                </div>
              </PrivacySection>

              {/* Information Disclosure */}
              <PrivacySection title="When We Disclose Information" icon={Lock}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    We do not sell your information. However, we may disclose your information:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>To enable participation in competitions</li>
                    <li>When you post publicly or link external profiles</li>
                    <li>To third-party service providers (e.g., hosting, support)</li>
                    <li>When required by law or legal process</li>
                    <li>To protect against fraud or threats to safety</li>
                  </ul>
                </div>
              </PrivacySection>

              {/* Your Choices */}
              <PrivacySection title="Your Choices" icon={Shield}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    You can choose not to provide some personal data. You can update or delete your profile info at any time. 
                    However, MachineHack may retain data for legal and analytics purposes.
                  </p>
                </div>
              </PrivacySection>

              {/* Third Party Websites */}
              <PrivacySection title="Third Party Websites" icon={Globe}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    The Services may link to third-party websites. Information you share on those sites is governed by their own privacy policies.
                  </p>
                </div>
              </PrivacySection>

              {/* Children's Privacy */}
              <PrivacySection title="Children's Privacy" icon={Users}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    We do not knowingly collect information from children under 13. If we learn that we have done so, we will delete the information. 
                    If you are under 18, do not use the Services.
                  </p>
                </div>
              </PrivacySection>

              {/* Data Security */}
              <PrivacySection title="Data Security" icon={Lock}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    We use physical, managerial, and technical safeguards. However, we cannot guarantee absolute security. 
                    You transfer information at your own risk.
                  </p>
                </div>
              </PrivacySection>

              {/* International Visitors */}
              <PrivacySection title="International Visitors" icon={Globe}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    Your information may be transferred or stored outside your country, including in India. By using the Services, you consent to this.
                  </p>
                </div>
              </PrivacySection>

              {/* Changes to Policy */}
              <PrivacySection title="Changes to This Policy" icon={Shield}>
                <div className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    We may update this Privacy Policy at any time. Continued use of the Services constitutes your acceptance of the updated policy.
                  </p>
                </div>
              </PrivacySection>

              {/* Contact Information */}
              <PrivacySection title="Contact Information" icon={Mail}>
                <div className="space-y-6">
                  <p className="text-muted-foreground leading-relaxed">
                    Contact MachineHack for questions about this Privacy Policy or your data:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-4 border border-border bg-card rounded-lg">
                      <Mail className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-foreground font-medium">Email</p>
                        <a 
                          href="mailto:info@analyticsindiamag.com" 
                          className="text-primary hover:text-primary/80 transition-colors"
                        >
                          info@analyticsindiamag.com
                        </a>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-4 border border-border bg-card rounded-lg">
                      <Globe className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-foreground font-medium">Support</p>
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
                </div>
              </PrivacySection>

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

