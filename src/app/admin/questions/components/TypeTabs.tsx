'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import QuestionList from './QuestionList'

interface Props {
  currentTab: string
  questions: any[]
  loading: boolean
  isFetching: boolean
  allTotal: number
  pagination: { total: number }
  onTabChange: (val: string | null) => void
  onEdit: (q: any) => void
  onDuplicate: (q: any) => void
  stickyTabs?: boolean
}

export default function TypeTabs({ currentTab, questions, loading, isFetching, allTotal, pagination, onTabChange, onEdit, onDuplicate, stickyTabs = true }: Props) {
  return (
    <Tabs value={currentTab} onValueChange={(val) => onTabChange(val === 'all' ? null : val)} className="w-full">
      <TabsList className={`grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 rounded-lg h-auto sm:h-9 p-1 sm:p-[3px] bg-muted ${stickyTabs ? 'sticky top-0 z-40' : ''}`}>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="all">
          All ({allTotal || pagination.total})
        </TabsTrigger>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="mcq">MCQ</TabsTrigger>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="short">Short Answer</TabsTrigger>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="scenario">Scenario</TabsTrigger>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="code">Code</TabsTrigger>
        <TabsTrigger className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm" value="audio">Audio</TabsTrigger>
      </TabsList>
      <div className="mt-6 pr-1 pb-6">
        {loading && questions.length === 0 && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        )}
        {isFetching && questions.length > 0 && (
          <div className="space-y-3 mb-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        )}

        {['all', 'mcq', 'short', 'scenario', 'code', 'audio'].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-0">
            <QuestionList 
              questions={questions} 
              onEdit={onEdit} 
              onDuplicate={onDuplicate}
              fetching={loading || isFetching}
              emptyMessage={
                tab === 'all' ? 'No questions yet.' :
                tab === 'mcq' ? 'No MCQ questions yet.' :
                tab === 'short' ? 'No short answer questions yet.' :
                tab === 'scenario' ? 'No scenario questions yet.' :
                tab === 'code' ? 'No coding questions yet.' :
                'No audio questions yet.'
              }
            />
          </TabsContent>
        ))}
      </div>
    </Tabs>
  )
}


