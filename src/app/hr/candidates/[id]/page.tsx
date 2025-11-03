'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import LoadingView from './components/LoadingView'
import NotFoundView from './components/NotFoundView'
import Header from './components/Header'
import SubmissionsTab from './components/SubmissionsTab'
import AnalysisTab from './components/AnalysisTab'
import QuestionTypesTab from './components/QuestionTypesTab'
import { useCandidateProfile } from './hooks/useCandidateProfile'

export default function CandidateProfilePage() {
  const { status, router, candidate, submissions, stats, loading, error } = useCandidateProfile()

  if (status === 'unauthenticated') { router.push('/login'); return null }
  if (loading) return <LoadingView />
  if (error || !candidate) return <NotFoundView message={error || 'The requested candidate could not be found.'} />

  return (
    <div className="container mx-auto p-6 hr-theme h-[calc(100vh-4rem)] overflow-hidden flex flex-col">
      <Header candidate={candidate} stats={stats && { totalSubmissions: stats.totalSubmissions, averageScore: stats.averageScore, submittedCount: stats.submittedCount, maxScore: stats.maxScore }} />
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <Tabs defaultValue="submissions" className="space-y-6 flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3 hr-header rounded-lg h-9 p-[3px]">
            <TabsTrigger value="submissions">Submissions</TabsTrigger>
            <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
            <TabsTrigger value="questions">Question Types</TabsTrigger>
          </TabsList>
          <TabsContent value="submissions" className="space-y-4 flex-1 overflow-auto min-h-0">
            <SubmissionsTab submissions={submissions} />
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
