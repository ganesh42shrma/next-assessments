'use client'

import { ReactNode } from 'react'

export default function AdminAssignmentsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
      {children}
    </div>
  )
}


