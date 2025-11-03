'use client'

import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { pollGenerationStatus } from '@/store/thunks/aiGenerationThunks'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'
import { Skeleton } from '@/components/ui/skeleton'

export default function AIGenerationProgressPage() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { activeJob, generatedQuestions } = useAppSelector((s) => s.aiGeneration)
  const searchParams = useSearchParams()

  // Rehydrate jobId from URL or localStorage if missing
  useEffect(() => {
    if (activeJob?.jobId) return
    const idFromUrl = searchParams.get('jobId')
    const idFromLocal = (!idFromUrl && typeof window !== 'undefined') ? localStorage.getItem('aiGenJobId') : null
    const jobId = idFromUrl || idFromLocal
    if (jobId) {
      dispatch(pollGenerationStatus(jobId))
    }
  }, [activeJob?.jobId, dispatch, searchParams])

  useEffect(() => {
    let timer: any
    async function tick() {
      if (!activeJob?.jobId) return
      // advance serverless-safe by POST then poll GET
      try {
        await fetch(`/api/admin/questions/ai-generate/${activeJob.jobId}/status`, { method: 'POST' })
      } catch {}
      await dispatch(pollGenerationStatus(activeJob.jobId))
    }
    if (activeJob?.jobId && activeJob.status !== 'completed' && activeJob.status !== 'failed') {
      tick()
      timer = setInterval(tick, 3000)
    }
    return () => timer && clearInterval(timer)
  }, [activeJob?.jobId, activeJob?.status, dispatch])

  if (!activeJob) {
    return <div className="p-6">No active generation job</div>
  }

  const cappedCompleted = Math.min(activeJob.progress.completed, activeJob.progress.total)
  const progressPercent = activeJob.progress.total
    ? Math.min(100, (cappedCompleted / activeJob.progress.total) * 100)
    : 0

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">AI Question Generation</h1>
      </div>
      <div>
        <div className="flex justify-between mb-2 text-sm text-muted-foreground">
          <span>
            Generating {cappedCompleted} of {activeJob.progress.total} questions
          </span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <Progress value={progressPercent} />
        {activeJob.progress.failed > 0 && (
          <p className="mt-2 text-red-600">{activeJob.progress.failed} questions failed</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {generatedQuestions.length === 0 && activeJob.status !== 'completed'
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="border rounded p-4 bg-[var(--card)]">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ))
          : generatedQuestions.map((q) => (
              <div key={q.tempId} className="border rounded p-4 bg-[var(--card)]">
                <div className="text-sm text-muted-foreground mb-1">{q.type.toUpperCase()}</div>
                <div className="font-medium mb-1">{q.title || 'Untitled'}</div>
                <div className="text-sm line-clamp-3">{q.prompt}</div>
              </div>
            ))}
      </div>

      {activeJob.status === 'completed' && (
        <div className="pt-2">
          <Button onClick={() => router.push(`/admin/questions/ai-generation/review?jobId=${encodeURIComponent(activeJob.jobId)}`)}>Review & Approve</Button>
        </div>
      )}
    </div>
  )
}


