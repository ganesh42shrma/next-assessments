'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function UnauthorizedView() {
  return (
    <div className="container mx-auto p-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Please log in to view submission details</h1>
        <Link href="/login">
          <Button>Login</Button>
        </Link>
      </div>
    </div>
  )
}


