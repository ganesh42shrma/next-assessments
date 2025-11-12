import type { Metadata } from 'next'
import { generateMetadata } from '@/lib/utils/seo'
import TermsPageContent from '@/components/terms/TermsPageContent'

export const metadata: Metadata = generateMetadata({
  title: 'Terms and Conditions | MachineHack',
  description: "Read MachineHack's terms and conditions. Understand the rules, restrictions, and agreements that govern your use of our AI hackathon platform.",
  keywords: [
    'terms and conditions',
    'terms of use',
    'user agreement',
    'legal terms',
    'MachineHack terms',
    'platform rules',
    'service agreement',
    'user rights',
  ],
  url: '/terms',
})

export default function TermsAndConditionsPage() {
  return <TermsPageContent />
}

