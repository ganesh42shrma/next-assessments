'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { pollGenerationStatus, bulkApproveQuestions } from '@/store/thunks/aiGenerationThunks'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useSearchParams } from 'next/navigation'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { updateQuestionField } from '@/store/slices/aiGenerationSlice'

export default function AIGenerationReviewPage() {
  const dispatch = useAppDispatch()
  const searchParams = useSearchParams()
  const { activeJob, generatedQuestions } = useAppSelector((s) => s.aiGeneration)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [approvedMap, setApprovedMap] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {}
    const idFromUrl = searchParams.get('jobId')
    const idFromLocal = (!idFromUrl && typeof window !== 'undefined') ? localStorage.getItem('aiGenJobId') : null
    const jobId = idFromUrl || idFromLocal || activeJob?.jobId
    if (!jobId) return {}
    try {
      const raw = localStorage.getItem(`aiGenApproved:${jobId}`)
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })
  const [showPendingOnly, setShowPendingOnly] = useState(true)

  // Ensure we have data (rehydrate)
  useEffect(() => {
    const idFromUrl = searchParams.get('jobId')
    const idFromLocal = (!idFromUrl && typeof window !== 'undefined') ? localStorage.getItem('aiGenJobId') : null
    const jobId = idFromUrl || idFromLocal || activeJob?.jobId
    if (jobId) dispatch(pollGenerationStatus(jobId))
  }, [dispatch, searchParams, activeJob?.jobId])

  const approveList = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected])

  const toggle = (id: string) => setSelected((s) => ({ ...s, [id]: !s[id] }))

  const onApprove = async () => {
    if (approveList.length === 0) return
    await dispatch(bulkApproveQuestions(approveList))
    // persist approvals locally by jobId for rehydration across sessions
    const jobId = searchParams.get('jobId') || (typeof window !== 'undefined' ? localStorage.getItem('aiGenJobId') : '')
    const next = { ...approvedMap }
    // map tempIds -> _ids from state if available
    approveList.forEach((tempId) => {
      const q = generatedQuestions.find((x) => x.tempId === tempId)
      const key = q?._id || tempId
      if (key) next[key] = true
    })
    setApprovedMap(next)
    if (jobId && typeof window !== 'undefined') {
      try { localStorage.setItem(`aiGenApproved:${jobId}`, JSON.stringify(next)) } catch {}
    }
    setSelected({})
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Review Generated Questions</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => history.back()}>Back</Button>
          <Button onClick={onApprove} disabled={approveList.length === 0}>Approve Selected</Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm text-muted-foreground inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={showPendingOnly}
            onChange={(e) => setShowPendingOnly(e.target.checked)}
          />
          Show only pending
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {generatedQuestions.length === 0
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-4 w-4" />
                </div>
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-5/6" />
              </Card>
            ))
          : generatedQuestions
              .filter((q) => {
                const key = (q._id || q.tempId) as string
                const isApproved = q.status === 'approved' || !!approvedMap[key]
                return showPendingOnly ? !isApproved : true
              })
              .map((q) => {
                const key = (q._id || q.tempId) as string
                const isApproved = q.status === 'approved' || !!approvedMap[key]
                return (
              <Card key={q.tempId} className={`p-4 ${isApproved ? 'opacity-75' : ''}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge>{q.type}</Badge>
                    {isApproved && <Badge variant="secondary">Approved</Badge>}
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={!!selected[q.tempId]}
                    onChange={() => toggle(q.tempId)}
                    disabled={isApproved}
                  />
                </div>
                <div className="mb-2">
                  <label className="text-sm text-muted-foreground">Title</label>
                  <Input
                    className="mt-1"
                    value={q.title || ''}
                    placeholder="Enter title"
                    onChange={(e) => dispatch(updateQuestionField({ tempId: q.tempId, field: 'title', value: e.target.value }))}
                    disabled={isApproved}
                  />
                </div>
                <div className="mb-2">
                  <label className="text-sm text-muted-foreground">Prompt</label>
                  <Textarea
                    className="mt-1"
                    value={q.prompt}
                    onChange={(e) => dispatch(updateQuestionField({ tempId: q.tempId, field: 'prompt', value: e.target.value }))}
                    disabled={isApproved}
                  />
                </div>
                {q.type === 'mcq' && (
                  <div className="mb-2">
                    <label className="text-sm text-muted-foreground">Options (one per line)</label>
                    <Textarea
                      className="mt-1"
                      value={(q.options || []).join('\n')}
                      onChange={(e) => {
                        const lines = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)
                        dispatch(updateQuestionField({ tempId: q.tempId, field: 'options', value: lines }))
                      }}
                      disabled={isApproved}
                    />
                  </div>
                )}
                {q.type === 'mcq' && Array.isArray(q.options) && (
                  <ul className="list-disc list-inside text-sm text-muted-foreground">
                    {q.options.map((opt, idx) => (
                      <li key={idx}>{opt}</li>
                    ))}
                  </ul>
                )}
              </Card>
            )})}
      </div>
    </div>
  )
}


