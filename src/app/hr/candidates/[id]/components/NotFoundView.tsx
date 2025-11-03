'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFoundView({ message }: { message: string }) {
  return (
    <div className="container mx-auto p-6 hr-theme">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Candidate Not Found</h1>
        <p className="text-gray-600 mb-4">{message}</p>
        <Link href="/hr/candidates">
          <Button className="hr-btn-primary">Back to Candidates</Button>
        </Link>
      </div>
    </div>
  )
}


