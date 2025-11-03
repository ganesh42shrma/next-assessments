'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import AssignmentList from './AssignmentList'

interface Props {
  currentTab: string
  assignments: any[]
  loading: boolean
  isFetching: boolean
  allTotal: number
  pagination: { total: number }
  onTabChange: (val: string | null) => void
  fetching: boolean
  getStatusColor: (status: string) => string
  formatDuration: (minutes: number) => string
  onActivate: (id: string) => void
  onEdit: (a: any) => void
  onDelete: (id: string) => void
}

export default function TypeTabs({ currentTab, assignments, loading, isFetching, allTotal, pagination, onTabChange, fetching, getStatusColor, formatDuration, onActivate, onEdit, onDelete }: Props) {
  const tabs = ['all', 'draft', 'active', 'completed']
  return (
    <Tabs value={currentTab} onValueChange={(val) => onTabChange(val === 'all' ? null : val)} className="w-full">
      <TabsList className="grid w-full grid-cols-4 hr-header rounded-lg h-9 p-[3px]">
        <TabsTrigger className="text-[var(--black)]/80 data-[state=active]:bg-white data-[state=active]:text-[var(--black)] data-[state=active]:shadow-sm" value="all">
          All ({allTotal || pagination.total})
        </TabsTrigger>
        <TabsTrigger className="text-[var(--black)]/80 data-[state=active]:bg-white data-[state=active]:text-[var(--black)] data-[state=active]:shadow-sm" value="draft">Draft</TabsTrigger>
        <TabsTrigger className="text-[var(--black)]/80 data-[state=active]:bg-white data-[state=active]:text-[var(--black)] data-[state=active]:shadow-sm" value="active">Active</TabsTrigger>
        <TabsTrigger className="text-[var(--black)]/80 data-[state=active]:bg-white data-[state=active]:text-[var(--black)] data-[state=active]:shadow-sm" value="completed">Completed</TabsTrigger>
      </TabsList>

      <div className="mt-6 max-h-[calc(100vh-16rem)] overflow-y-auto pr-1 pb-24">
        {loading && assignments.length === 0 && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse h-16 rounded-md bg-gray-100" />
            ))}
          </div>
        )}
        {isFetching && assignments.length > 0 && (
          <div className="space-y-3 mb-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse h-12 rounded-md bg-gray-100" />
            ))}
          </div>
        )}

        {tabs.map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-0">
            <AssignmentList
              assignments={assignments}
              fetching={fetching}
              getStatusColor={getStatusColor}
              formatDuration={formatDuration}
              onActivate={onActivate}
              onEdit={onEdit}
              onDelete={onDelete}
              emptyMessage={
                tab === 'all'
                  ? 'No assignments yet.'
                  : tab === 'draft'
                  ? 'No assignments in Drafts.'
                  : tab === 'active'
                  ? 'No active assignments.'
                  : 'No completed assignments.'
              }
            />
          </TabsContent>
        ))}
      </div>
    </Tabs>
  )
}


