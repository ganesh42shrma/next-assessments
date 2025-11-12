import type { Metadata } from 'next'
import { generateMetadata } from '@/lib/utils/seo'
import PrivacyPageContent from '@/components/privacy/PrivacyPageContent'

export const metadata: Metadata = generateMetadata({
  title: 'Privacy Policy | MachineHack',
  description: 'Learn how MachineHack collects, uses, and protects your personal information. Our commitment to your privacy and data security.',
  keywords: [
    'privacy policy',
    'data protection',
    'personal information',
    'cookie policy',
    'data security',
    'MachineHack privacy',
    'user data',
    'information handling',
  ],
  url: '/privacy',
})

export default function PrivacyPolicyPage() {
  return <PrivacyPageContent />
}
