'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import AssignmentForm from '@/components/AssignmentForm'

export default function NewAssignmentPage() {
  const router = useRouter()

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/admin/assignments">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Assignments
          </Link>
        </Button>
        <h1 className="text-2xl font-bold">Create New Assignment</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <AssignmentForm
            onSuccess={() => {
              // After creating, go back to the list
              router.push('/admin/assignments')
            }}
            onCancel={() => {
              router.push('/admin/assignments')
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}


