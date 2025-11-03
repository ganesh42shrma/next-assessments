'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PlusSquare, ClipboardList, Sparkles, Eye } from 'lucide-react'
 

export default function QuickActionsPage() {
  const [latestJobId, setLatestJobId] = useState<string | null>(null)

  useEffect(() => {
    const loadJobId = () => {
      try {
        const id = localStorage.getItem('aiGenJobId')
        if (id) setLatestJobId(id)
      } catch {}
    }
    loadJobId()
  }, [])

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold hr-text-primary">Quick Actions</h1>
        <p className="hr-text-secondary">Jump into common admin tasks.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Add Question</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Create a new assessment question.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/questions/new">
                <PlusSquare className="w-4 h-4 mr-2" />
                Create Question
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Create Assignment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Build and assign a new assessment.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/assignments/new">
                <ClipboardList className="w-4 h-4 mr-2" />
                New Assignment
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">AI Generate Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Use AI to generate multiple questions from a JD.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/questions/ai-generation/new">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Generate
              </Link>
            </Button>
            <div className="mt-3">
              {latestJobId ? (
                <Button asChild variant="outline">
                  <Link href={`/admin/questions/ai-generation/review?jobId=${encodeURIComponent(latestJobId)}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    Review Latest Generated
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  <Eye className="w-4 h-4 mr-2" />
                  Review Latest Generated
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


