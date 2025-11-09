'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus } from 'lucide-react'

interface Props {
  fetching: boolean
}

export default function AssignmentsHeader({ fetching }: Props) {
  return (
    <div className="flex justify-between items-center mb-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Assignment Management</h1>
        <p className="text-muted-foreground">Create and manage assessment assignments</p>
      </div>
      <Button asChild>
        <Link href="/admin/assignments/new">
          <Plus className="w-4 h-4 mr-2" />
          Create Assignment
        </Link>
      </Button>
    </div>
  )
}


