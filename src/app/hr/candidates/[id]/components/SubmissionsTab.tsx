'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileText, Calendar } from 'lucide-react'

export default function SubmissionsTab({ submissions }: { submissions: any[] }) {
  return (
    <Card className="hr-card">
      <CardHeader className="hr-card-header">
        <CardTitle className="hr-text-primary">Assignment Submissions</CardTitle>
        <CardDescription className="hr-text-secondary">All assignments completed by this candidate</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {submissions.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No submissions found</p>
          </div>
        ) : (
          <div className="pr-2">
            {submissions.map((s: any, idx: number) => (
              <div key={s._id} className="py-2 px-3 border-b last:border-b-0" style={{ backgroundColor: idx % 2 === 0 ? 'var(--hr-header)' : 'var(--hr-header-dark)', borderColor: 'var(--hr-border-subtle)' }}>
                <div className="flex items-center gap-3">
                  <span className="font-semibold hr-text-primary truncate flex-1 min-w-0">{s.assignment.title}</span>
                  <span className="text-sm hr-text-muted w-16 text-right whitespace-nowrap">{s.assignment.duration}m</span>
                  <span className="text-sm hr-text-secondary w-28 flex items-center justify-end gap-1 whitespace-nowrap">
                    <Calendar className="w-4 h-4" />
                    {new Date(s.submittedAt || s.startedAt).toLocaleDateString()}
                  </span>
                  <span className="w-28 flex justify-end">
                    <Badge className={`${s.submittedAt ? 'hr-badge-success' : 'hr-badge-warning'} whitespace-nowrap`}>{s.submittedAt ? 'Completed' : 'Draft'}</Badge>
                  </span>
                  <span className="w-24 text-right hr-text-primary text-xl font-bold whitespace-nowrap">{s.totalScore}/{s.maxTotalScore}</span>
                  <span className="w-12 text-right text-sm hr-text-secondary whitespace-nowrap">{Math.round((s.totalScore / s.maxTotalScore) * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


