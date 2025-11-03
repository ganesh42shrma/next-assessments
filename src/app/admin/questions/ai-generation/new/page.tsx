'use client'

import { useRouter } from 'next/navigation'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { initiateAIGeneration } from '@/store/thunks/aiGenerationThunks'
import { startGeneration } from '@/store/slices/aiGenerationSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Sparkles } from 'lucide-react'

const configSchema = z
  .object({
    jdText: z.string().min(100, 'Job description too short'),
    mcqCount: z.number().min(0).max(5),
    shortCount: z.number().min(0).max(5),
    scenarioCount: z.number().min(0).max(5),
    codeCount: z.number().min(0).max(5),
    audioCount: z.number().min(0).max(5),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    techStack: z.array(z.string()).min(1, 'Select at least one tech'),
    codeLanguages: z.array(z.string()).optional(),
  })
  .refine((data) => {
    const total = data.mcqCount + data.shortCount + data.scenarioCount + data.codeCount + data.audioCount
    return total > 0 && total <= 20
  }, { message: 'Total questions must be between 1 and 20' })

export default function AIGenerationNewPage() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { activeJob } = useAppSelector((s) => s.aiGeneration)

  const form = useForm<z.infer<typeof configSchema>>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      jdText: '',
      mcqCount: 3,
      shortCount: 2,
      scenarioCount: 0,
      codeCount: 2,
      audioCount: 0,
      difficulty: 'medium',
      techStack: [],
      codeLanguages: ['javascript', 'python'],
    },
  })

  const onSubmit = async (data: z.infer<typeof configSchema>) => {
    const config = {
      jdText: data.jdText,
      questionCounts: {
        mcq: data.mcqCount,
        short: data.shortCount,
        scenario: data.scenarioCount,
        code: data.codeCount,
        audio: data.audioCount,
      },
      difficulty: data.difficulty,
      techStack: data.techStack,
      codeLanguages: data.codeLanguages,
    }
    dispatch(startGeneration(config))
    const res = await dispatch(initiateAIGeneration(config)).unwrap()
    try { localStorage.setItem('aiGenJobId', res.jobId) } catch {}
    router.push(`/admin/questions/ai-generation/progress?jobId=${encodeURIComponent(res.jobId)}`)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold inline-flex items-center gap-2">
          <Sparkles className="w-5 h-5" /> AI Question Generator
        </h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-3xl">
        <div>
          <Label htmlFor="jd">Job Description</Label>
          <Textarea id="jd" {...form.register('jdText')} className="mt-2" />
          {form.formState.errors.jdText && (
            <p className="text-red-600 mt-1">{form.formState.errors.jdText.message as string}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="mcq">MCQ Questions</Label>
            <Input id="mcq" type="number" {...form.register('mcqCount', { valueAsNumber: true })} />
          </div>
          <div>
            <Label htmlFor="short">Short Answer</Label>
            <Input id="short" type="number" {...form.register('shortCount', { valueAsNumber: true })} />
          </div>
          <div>
            <Label htmlFor="scenario">Scenario</Label>
            <Input id="scenario" type="number" {...form.register('scenarioCount', { valueAsNumber: true })} />
          </div>
          <div>
            <Label htmlFor="code">Coding</Label>
            <Input id="code" type="number" {...form.register('codeCount', { valueAsNumber: true })} />
          </div>
          <div>
            <Label htmlFor="audio">Audio</Label>
            <Input id="audio" type="number" {...form.register('audioCount', { valueAsNumber: true })} />
          </div>
        </div>

        <div>
          <Label htmlFor="difficulty">Difficulty</Label>
          <select id="difficulty" className="mt-2 w-full border rounded h-10 px-3" {...form.register('difficulty')}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div>
          <Label>Technology Stack</Label>
          <Input
            placeholder="Comma separated e.g. react, node, aws"
            className="mt-2"
            onChange={(e) => {
              const arr = e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
              form.setValue('techStack', arr)
            }}
          />
        </div>

        <div>
          <Label>Code Languages</Label>
          <Input
            placeholder="Comma separated e.g. javascript, python"
            className="mt-2"
            onChange={(e) => {
              const arr = e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
              form.setValue('codeLanguages', arr)
            }}
          />
        </div>

        <Button type="submit" disabled={activeJob?.status === 'in_progress'}>
          Generate Questions
        </Button>
      </form>
    </div>
  )
}


