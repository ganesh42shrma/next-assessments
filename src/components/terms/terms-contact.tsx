'use client'

import { Mail, Globe } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import TermsSection from './terms-section'

export default function TermsContact() {
  return (
    <>
      {/* Contact Information */}
      <TermsSection title="Contact Information" icon={Mail}>
        <div className="space-y-6">
          <p className="text-muted-foreground leading-relaxed">
            If you have any questions about these Terms and Conditions, please contact us:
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
      </TermsSection>

      {/* Last Updated */}
      <div className="text-center pt-8">
        <Separator className="mb-8" />
        <p className="text-muted-foreground text-sm">
          Last updated: January 2024 | Version 1.0
        </p>
      </div>
    </>
  )
}

