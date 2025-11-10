'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft, User, Award, CheckCircle, FileText } from 'lucide-react'

interface Props {
  candidate: { name: string; email: string; role: string; createdAt: string }
  stats: { totalSubmissions: number; averageScore: number; submittedCount: number; maxScore: number } | null
  backHref?: string
}

export default function Header({ candidate, stats, backHref }: Props) {
  const backLink = backHref ?? '/hr/candidates'

  return (
    <div className="mb-6 sticky top-0 z-10">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
            <User className="w-8 h-8 text-gray-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold hr-text-primary">{candidate.name}</h1>
            <p className="text-lg hr-text-secondary">{candidate.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge className={candidate.role === 'user' ? 'bg-blue-100 text-blue-800 capitalize' : 'hr-badge-secondary capitalize'}>{candidate.role}</Badge>
              <span className="text-sm hr-text-muted">Joined {new Date(candidate.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-3 w-full max-w-2xl">
          <Link href={backLink}>
            <Button variant="outline" size="sm" className="hr-btn-secondary">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Candidates
            </Button>
          </Link>
          {stats && (
            <Card className="hr-metric-card w-full">
              <CardContent className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Award className="w-5 h-5 text-[var(--black)]" />
                      <p className="text-sm">Total Submissions</p>
                    </div>
                    <p className="text-2xl font-bold">{stats.totalSubmissions}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="w-5 h-5 text-[var(--black)]" />
                      <p className="text-sm">Average Score</p>
                    </div>
                    <p className="text-2xl font-bold">{stats.averageScore}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="w-5 h-5 text-[var(--black)]" />
                      <p className="text-sm">Completed</p>
                    </div>
                    <p className="text-2xl font-bold">{stats.submittedCount}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Award className="w-5 h-5 text-[var(--black)]" />
                      <p className="text-sm">Highest Score</p>
                    </div>
                    <p className="text-2xl font-bold">{stats.maxScore}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}


