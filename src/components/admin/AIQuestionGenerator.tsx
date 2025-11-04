'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { initiateAIGeneration } from '@/store/thunks/aiGenerationThunks'
import { startGeneration } from '@/store/slices/aiGenerationSlice'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

const configSchema = z
  .object({
    jdText: z.string().min(100, 'Job description too short'),
    mcqCount: z.coerce.number().int('Must be an integer').min(0, 'Cannot be negative').max(5, 'Max 5'),
    shortCount: z.coerce.number().int('Must be an integer').min(0, 'Cannot be negative').max(5, 'Max 5'),
    scenarioCount: z.coerce.number().int('Must be an integer').min(0, 'Cannot be negative').max(5, 'Max 5'),
    codeCount: z.coerce.number().int('Must be an integer').min(0, 'Cannot be negative').max(5, 'Max 5'),
    audioCount: z.coerce.number().int('Must be an integer').min(0, 'Cannot be negative').max(5, 'Max 5'),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    techStack: z.array(z.string()).min(1, 'Select at least one tech'),
    codeLanguages: z.array(z.string()).min(1, 'Select at least one language'),
  })
  .refine((data) => {
    const total = data.mcqCount + data.shortCount + data.scenarioCount + data.codeCount + data.audioCount
    return total > 0 && total <= 20
  }, { message: 'Total questions must be between 1 and 20' })

type ConfigSchema = z.infer<typeof configSchema>

export function AIQuestionGenerator({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { activeJob } = useAppSelector((s) => s.aiGeneration)

  const form = useForm<ConfigSchema>({
    resolver: zodResolver(configSchema) as any,
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      jdText: '',
      mcqCount: 3,
      shortCount: 2,
      scenarioCount: 0,
      codeCount: 2,
      audioCount: 0,
      difficulty: 'medium',
      techStack: [],
      codeLanguages: [],
    },
  })

  // Ensure array fields are registered and initial validation runs so errors show upfront
  useEffect(() => {
    form.register('techStack')
    form.register('codeLanguages')
    form.trigger(['techStack', 'codeLanguages'])
    // Debug: initial errors/state
    // eslint-disable-next-line no-console
    console.log('AIQG:init', {
      defaultValues: form.getValues(),
      errors: form.formState.errors,
      isValid: form.formState.isValid,
    })
  }, [])

  const techStackInputValue = (form.watch('techStack') || []).join(', ')
  const codeLanguagesInputValue = (form.watch('codeLanguages') || []).join(', ')

  // Debug: log error changes
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log('AIQG:errors', form.formState.errors, 'isValid', form.formState.isValid)
  }, [form.formState.errors, form.formState.isValid])

  const onSubmit = async (data: ConfigSchema) => {
    // eslint-disable-next-line no-console
    console.log('AIQG:onSubmit payload', data)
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
    onOpenChange(false)
    router.push(`/admin/questions/ai-generation/progress?jobId=${encodeURIComponent(res.jobId)}`)
  }

  const onInvalid = (errors: any) => {
    // eslint-disable-next-line no-console
    console.log('AIQG:onInvalid', errors)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AI Question Generator</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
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
              <Input id="mcq" type="number" min={0} max={5} step={1} {...form.register('mcqCount')} />
              {form.formState.errors.mcqCount && (
                <p className="text-red-600 mt-1">{form.formState.errors.mcqCount.message as string}</p>
              )}
            </div>
            <div>
              <Label htmlFor="short">Short Answer</Label>
              <Input id="short" type="number" min={0} max={5} step={1} {...form.register('shortCount')} />
              {form.formState.errors.shortCount && (
                <p className="text-red-600 mt-1">{form.formState.errors.shortCount.message as string}</p>
              )}
            </div>
            <div>
              <Label htmlFor="scenario">Scenario</Label>
              <Input id="scenario" type="number" min={0} max={5} step={1} {...form.register('scenarioCount')} />
              {form.formState.errors.scenarioCount && (
                <p className="text-red-600 mt-1">{form.formState.errors.scenarioCount.message as string}</p>
              )}
            </div>
            <div>
              <Label htmlFor="code">Coding</Label>
              <Input id="code" type="number" min={0} max={5} step={1} {...form.register('codeCount')} />
              {form.formState.errors.codeCount && (
                <p className="text-red-600 mt-1">{form.formState.errors.codeCount.message as string}</p>
              )}
            </div>
            <div>
              <Label htmlFor="audio">Audio</Label>
              <Input id="audio" type="number" min={0} max={5} step={1} {...form.register('audioCount')} />
              {form.formState.errors.audioCount && (
                <p className="text-red-600 mt-1">{form.formState.errors.audioCount.message as string}</p>
              )}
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
              value={techStackInputValue}
              onChange={(e) => {
                const arr = e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                form.setValue('techStack', arr, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
                // eslint-disable-next-line no-console
                console.log('AIQG:techStack set', arr)
              }}
            />
            {form.formState.errors.techStack && (
              <p className="text-red-600 mt-1">{form.formState.errors.techStack.message as string}</p>
            )}
          </div>

          <div>
            <Label>Code Languages</Label>
            <Input
              placeholder="Comma separated e.g. javascript, python"
              className="mt-2"
              value={codeLanguagesInputValue}
              onChange={(e) => {
                const arr = e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                form.setValue('codeLanguages', arr, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
                // eslint-disable-next-line no-console
                console.log('AIQG:codeLanguages set', arr)
              }}
            />
            {form.formState.errors.codeLanguages && (
              <p className="text-red-600 mt-1">{form.formState.errors.codeLanguages.message as string}</p>
            )}
          </div>

          {form.formState.errors.root?.message && (
            <p className="text-red-600">{form.formState.errors.root.message as string}</p>
          )}

          <Button type="submit" disabled={activeJob?.status === 'in_progress'}>
            Generate Questions
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}


