'use client'

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAppDispatch } from '@/store/hooks'
import { createQuestion, updateQuestion } from '@/store/slices/questionSlice'
import { questionSchema, QuestionFormData } from './schema'
import { JUDGE0_LANGUAGES } from '@/utils/constants'

interface Params {
  question?: any
  onSuccess: () => void
}

export function useQuestionForm({ question, onSuccess }: Params) {
  const dispatch = useAppDispatch()

  const form = useForm<QuestionFormData>({
    resolver: zodResolver(questionSchema) as any,
    defaultValues: {
      title: question?.title || '',
      prompt: question?.prompt || '',
      type: question?.type || 'mcq',
      maxScore: question?.maxScore || 5,
      language: question?.language || '',
      answerKey: question?.answerKey || '',
      codeConfigs: question?.codeConfigs || undefined,
      aiInterviewConfig: question?.aiInterviewConfig || undefined,
    } as any,
  })

  const questionType = form.watch('type')

  const [options, setOptions] = useState<string[]>([''])
  const [mcqAllowMultiple, setMcqAllowMultiple] = useState<boolean>(false)
  const [correctOptionIndices, setCorrectOptionIndices] = useState<Set<number>>(new Set())

  const [bulkMcqMode, setBulkMcqMode] = useState<boolean>(false)
  const [bulkMcqs, setBulkMcqs] = useState<Array<{ prompt: string; options: string[]; allowMultiple: boolean; correct: Set<number> }>>([
    { prompt: '', options: [''], allowMultiple: false, correct: new Set() },
  ])

  const [keywords, setKeywords] = useState<string[]>([])
  const [mustInclude, setMustInclude] = useState<string[]>([])
  const [misconceptions, setMisconceptions] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [mustIncludeInput, setMustIncludeInput] = useState('')
  const [misconceptionInput, setMisconceptionInput] = useState('')

  const [codeConfigs, setCodeConfigs] = useState<Array<{ language: string; preCode?: string; exampleInput?: string; exampleOutput?: string; testCases: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }> }>>(
    question?.codeConfigs || (question?.language ? [{ language: question.language, preCode: '', exampleInput: '', exampleOutput: '', testCases: [] }] : [])
  )
  const [newLang, setNewLang] = useState('')

  useEffect(() => {
    if (question) {
      setOptions(question.options || [''])
      if (question.type === 'mcq' && question.answerKey) {
        const parts = String(question.answerKey).split('||')
        if (parts.length > 1) setMcqAllowMultiple(true)
        const idxs = new Set<number>()
        parts.forEach((ans: string) => {
          const idx = (question.options || []).findIndex((opt: string) => opt === ans)
          if (idx >= 0) idxs.add(idx)
        })
        setCorrectOptionIndices(idxs)
      }
      setKeywords(question.rubric?.keywords || [])
      setMustInclude(question.rubric?.mustInclude || [])
      setMisconceptions(question.rubric?.misconceptions || [])
    }
  }, [question])

  const addOption = () => setOptions(prev => [...prev, ''])
  const removeOption = (index: number) => {
    setOptions(prev => prev.filter((_, i) => i !== index))
    setCorrectOptionIndices(prev => {
      const next = new Set<number>()
      prev.forEach(i => {
        if (i === index) return
        next.add(i > index ? i - 1 : i)
      })
      return next
    })
  }
  const updateOption = (index: number, value: string) => setOptions(prev => prev.map((v, i) => (i === index ? value : v)))
  const toggleCorrectIndex = (index: number) => {
    setCorrectOptionIndices(prev => {
      const next = new Set(prev)
      if (mcqAllowMultiple) {
        if (next.has(index)) next.delete(index)
        else next.add(index)
      } else {
        next.clear()
        next.add(index)
      }
      return next
    })
  }

  const addBulkMcq = () => setBulkMcqs(prev => [...prev, { prompt: '', options: [''], allowMultiple: false, correct: new Set() }])
  const removeBulkMcq = (idx: number) => setBulkMcqs(prev => prev.filter((_, i) => i !== idx))
  const setBulkPrompt = (idx: number, val: string) => setBulkMcqs(prev => {
    const next = [...prev]
    next[idx] = { ...next[idx], prompt: val }
    return next
  })
  const addBulkOption = (qIdx: number) => setBulkMcqs(prev => {
    const next = [...prev]
    next[qIdx] = { ...next[qIdx], options: [...next[qIdx].options, ''] }
    return next
  })
  const removeBulkOption = (qIdx: number, optIdx: number) => setBulkMcqs(prev => {
    const next = [...prev]
    const opts = next[qIdx].options.filter((_, i) => i !== optIdx)
    const corrected = new Set<number>()
    Array.from(next[qIdx].correct).forEach(i => { if (i !== optIdx) corrected.add(i > optIdx ? i - 1 : i) })
    next[qIdx] = { ...next[qIdx], options: opts, correct: corrected }
    return next
  })
  const setBulkOption = (qIdx: number, optIdx: number, val: string) => setBulkMcqs(prev => {
    const next = [...prev]
    const opts = [...next[qIdx].options]
    opts[optIdx] = val
    next[qIdx] = { ...next[qIdx], options: opts }
    return next
  })
  const toggleBulkAllowMultiple = (qIdx: number, allow: boolean) => setBulkMcqs(prev => {
    const next = [...prev]
    const corrected = new Set<number>(next[qIdx].correct)
    if (!allow && corrected.size > 1) {
      const first = Array.from(corrected).sort((a, b) => a - b)[0]
      next[qIdx].correct = new Set<number>([first])
    }
    next[qIdx] = { ...next[qIdx], allowMultiple: allow }
    return next
  })
  const toggleBulkCorrect = (qIdx: number, optIdx: number) => setBulkMcqs(prev => {
    const next = [...prev]
    const set = new Set<number>(next[qIdx].correct)
    if (next[qIdx].allowMultiple) {
      if (set.has(optIdx)) set.delete(optIdx)
      else set.add(optIdx)
    } else {
      set.clear(); set.add(optIdx)
    }
    next[qIdx].correct = set
    return next
  })

  const onSubmit = async (data: QuestionFormData) => {
    const trimmedPrompt = (data.prompt || '').trim()

    if (questionType === 'mcq') {
      if (!bulkMcqMode && !trimmedPrompt) {
        form.setError('prompt', { type: 'manual', message: 'Prompt is required.' })
        return
      }
      form.clearErrors('prompt')

      if (!bulkMcqMode) {
        const selectedIndices = Array.from(correctOptionIndices).filter((i) => (options[i] || '').trim())
        if (selectedIndices.length === 0) {
          form.setError('answerKey', { type: 'manual', message: 'Select at least one correct option.' })
          return
        }
        form.clearErrors('answerKey')
      }
    } else if (!trimmedPrompt) {
      form.setError('prompt', { type: 'manual', message: 'Prompt is required.' })
      return
    } else {
      form.clearErrors('prompt')
    }

    try {
      let computedAnswerKey = data.answerKey
      if (questionType === 'mcq' && !bulkMcqMode) {
        const selected = Array.from(correctOptionIndices)
          .sort((a, b) => a - b)
          .map((i) => (options[i] || '').trim())
          .filter(Boolean)
        if (selected.length > 0) computedAnswerKey = mcqAllowMultiple ? selected.join('||') : selected[0]
      }

      const questionData: any = {
        ...data,
        prompt: trimmedPrompt || undefined,
        options: questionType === 'mcq' ? options.filter(opt => opt.trim()) : undefined,
        answerKey: questionType === 'mcq' && !bulkMcqMode ? computedAnswerKey : data.answerKey,
        rubric: {
          keywords,
          mustInclude,
          misconceptions: misconceptions.length > 0 ? misconceptions : undefined,
        },
        codeConfigs: questionType === 'code' ? codeConfigs : undefined,
        language: questionType === 'code' && codeConfigs.length > 0 ? undefined : data.language,
      }

      if (question) {
        await dispatch(updateQuestion({ id: question._id, data: questionData })).unwrap()
      } else if (questionType === 'mcq' && bulkMcqMode) {
        const payloads = bulkMcqs
          .map((q) => {
            const opts = q.options.map(o => o.trim()).filter(Boolean)
            if (!q.prompt.trim() || opts.length === 0 || q.correct.size === 0) return null
            const answers = Array.from(q.correct).sort((a, b) => a - b).map(i => opts[i]).filter(Boolean)
            const answerKey = q.allowMultiple ? answers.join('||') : answers[0]
            return {
              prompt: q.prompt.trim(),
              type: 'mcq' as const,
              options: opts,
              answerKey,
              rubric: {
                keywords,
                mustInclude,
                misconceptions: misconceptions.length > 0 ? misconceptions : undefined,
              },
              maxScore: questionData.maxScore,
            }
          })
          .filter(Boolean) as any[]

        if (payloads.length === 0) throw new Error('Please complete at least one MCQ with a prompt, options, and a correct answer.')
        await Promise.all(payloads.map(p => dispatch(createQuestion(p)).unwrap()))
      } else {
        await dispatch(createQuestion(questionData)).unwrap()
      }

      onSuccess()
    } catch (error: any) {
      const message = error?.message || 'Failed to save question.'
      if (typeof window !== 'undefined') {
        alert(message)
      }
      console.error('Failed to save question:', error)
    }
  }

  const judgeLanguages = useMemo(() => Object.entries(JUDGE0_LANGUAGES), [])

  return {
    form,
    questionType,
    options,
    mcqAllowMultiple,
    correctOptionIndices,
    setMcqAllowMultiple,
    setCorrectOptionIndices,
    addOption,
    removeOption,
    updateOption,
    toggleCorrectIndex,
    bulkMcqMode,
    setBulkMcqMode,
    bulkMcqs,
    addBulkMcq,
    removeBulkMcq,
    setBulkPrompt,
    addBulkOption,
    removeBulkOption,
    setBulkOption,
    toggleBulkAllowMultiple,
    toggleBulkCorrect,
    keywords,
    setKeywords,
    mustInclude,
    setMustInclude,
    misconceptions,
    setMisconceptions,
    keywordInput,
    setKeywordInput,
    mustIncludeInput,
    setMustIncludeInput,
    misconceptionInput,
    setMisconceptionInput,
    codeConfigs,
    setCodeConfigs,
    newLang,
    setNewLang,
    onSubmit,
    judgeLanguages,
    question,
  }
}


