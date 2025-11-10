'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import LoadingView from '@/app/hr/candidates/[id]/components/LoadingView'
import NotFoundView from '@/app/hr/candidates/[id]/components/NotFoundView'
import Header from '@/app/hr/candidates/[id]/components/Header'
import AnalysisTab from '@/app/hr/candidates/[id]/components/AnalysisTab'
import QuestionTypesTab from '@/app/hr/candidates/[id]/components/QuestionTypesTab'
import { useCandidateProfile } from '@/app/hr/candidates/[id]/hooks/useCandidateProfile'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Calendar } from 'lucide-react'

export default function AdminCandidateProfilePage() {
  const { status, router, candidate, submissions, stats, loading, error } = useCandidateProfile()

  if (status === 'unauthenticated') { router.push('/login'); return null }
  if (loading) return <LoadingView />
  if (error || !candidate) {
    return (
      <NotFoundView
        message={error || 'The requested candidate could not be found.'}
        backHref="/admin/candidates"
        backLabel="Return to Admin Candidates"
      />
    )
  }

  return (
    <div className="container mx-auto p-6 h-[calc(100vh-4rem)] overflow-hidden flex flex-col">
      <Header
        candidate={candidate}
        stats={stats && { totalSubmissions: stats.totalSubmissions, averageScore: stats.averageScore, submittedCount: stats.submittedCount, maxScore: stats.maxScore }}
        backHref="/admin/candidates"
      />
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <Tabs defaultValue="submissions" className="space-y-6 flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3 hr-header rounded-lg h-9 p-[3px] sticky top-0 z-40 bg-(--black) text-white">
            <TabsTrigger className="text-white data-[state=active]:bg-white data-[state=active]:text-(--black) data-[state=active]:shadow-sm" value="submissions">Submissions</TabsTrigger>
            <TabsTrigger className="text-white data-[state=active]:bg-white data-[state=active]:text-(--black) data-[state=active]:shadow-sm" value="analysis">AI Analysis</TabsTrigger>
            <TabsTrigger className="text-white data-[state=active]:bg-white data-[state=active]:text-(--black) data-[state=active]:shadow-sm" value="questions">Question Types</TabsTrigger>
          </TabsList>
          <TabsContent value="submissions" className="space-y-4 flex-1 overflow-auto min-h-0">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Submissions</CardTitle>
                <CardDescription>All assignments completed by this candidate</CardDescription>
              </CardHeader>
              <CardContent>
                {submissions.length === 0 ? (
                  <div className="text-center py-8 text-sm text-muted-foreground">No submissions found</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[40%]">Assignment</TableHead>
                          <TableHead className="w-[10%] text-right">Duration</TableHead>
                          <TableHead className="w-[20%] text-right">Date</TableHead>
                          <TableHead className="w-[15%] text-right">Status</TableHead>
                          <TableHead className="w-[10%] text-right">Score</TableHead>
                          <TableHead className="w-[5%] text-right">%</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {submissions.map((s: any) => {
                          const date = new Date(s.submittedAt || s.startedAt)
                          const percent = s.maxTotalScore ? Math.round((s.totalScore / s.maxTotalScore) * 100) : 0
                          const isCompleted = Boolean(s.submittedAt)
                          return (
                            <TableRow key={s._id}>
                              <TableCell className="font-medium truncate">{s.assignment?.title || '-'}</TableCell>
                              <TableCell className="text-right text-muted-foreground whitespace-nowrap">{s.assignment?.duration}m</TableCell>
                              <TableCell className="text-right text-muted-foreground whitespace-nowrap flex items-center justify-end gap-1">
                                <Calendar className="w-4 h-4" /> {date.toLocaleDateString()}
                              </TableCell>
                              <TableCell className="text-right">
                                <Badge className={isCompleted ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                  {isCompleted ? 'Completed' : 'Draft'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right font-semibold">{s.totalScore}/{s.maxTotalScore}</TableCell>
                              <TableCell className="text-right text-muted-foreground">{percent}%</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="analysis" className="space-y-4 flex-1 overflow-auto min-h-0">
            <AnalysisTab submissions={submissions} />
          </TabsContent>
          <TabsContent value="questions" className="space-y-4 flex-1 overflow-auto min-h-0">
            <QuestionTypesTab breakdown={stats?.questionTypeBreakdown || {}} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}


