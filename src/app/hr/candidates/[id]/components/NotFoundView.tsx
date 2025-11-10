'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface Props {
  message: string
  backHref?: string
  backLabel?: string
}

export default function NotFoundView({ message, backHref, backLabel }: Props) {
  const href = backHref ?? '/hr/candidates'
  const label = backLabel ?? 'Back to Candidates'

  return (
    <div className="container mx-auto p-6 hr-theme">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Candidate Not Found</h1>
        <p className="text-gray-600 mb-4">{message}</p>
        <Link href={href}>
          <Button className="hr-btn-primary">{label}</Button>
        </Link>
      </div>
    </div>
  )
}


