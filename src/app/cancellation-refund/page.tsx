import type { Metadata } from 'next'
import { generateMetadata } from '@/lib/utils/seo'
import CancellationRefundPageContent from '@/components/cancellation-refund/CancellationRefundPageContent'

export const metadata: Metadata = generateMetadata({
  title: 'Cancellation & Refund Policy | MachineHack',
  description: "Learn about MachineHack's subscription fees, cancellation procedures, and refund policies. Understand your rights and obligations as a subscriber.",
  keywords: [
    'cancellation policy',
    'refund policy',
    'subscription fees',
    'account cancellation',
    'MachineHack subscription',
    'billing policy',
    'payment terms',
    'subscription management',
  ],
  url: '/cancellation-refund',
})

export default function CancellationRefundPolicyPage() {
  return <CancellationRefundPageContent />
}
