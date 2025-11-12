'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { X, Plus, Sparkles, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { UseFormReturn } from 'react-hook-form'
import type { QuestionFormData } from './schema'
import { RichTextEditor } from '@/components/ui/rich-text-editor'

interface Props {
  form: UseFormReturn<QuestionFormData>
  question?: any
  questionType: string
  options: string[]
  mcqAllowMultiple: boolean
  correctOptionIndices: Set<number>
  setMcqAllowMultiple: (v: boolean) => void
  addOption: () => void
  removeOption: (i: number) => void
  updateOption: (i: number, v: string) => void
  toggleCorrectIndex: (i: number) => void
  bulkMcqMode: boolean
  setBulkMcqMode: (v: boolean) => void
  bulkMcqs: Array<{ prompt: string; options: string[]; allowMultiple: boolean; correct: Set<number> }>
  addBulkMcq: () => void
  removeBulkMcq: (idx: number) => void
  setBulkPrompt: (idx: number, v: string) => void
  addBulkOption: (qIdx: number) => void
  removeBulkOption: (qIdx: number, optIdx: number) => void
  setBulkOption: (qIdx: number, optIdx: number, v: string) => void
  toggleBulkAllowMultiple: (qIdx: number, allow: boolean) => void
  toggleBulkCorrect: (qIdx: number, optIdx: number) => void
  keywords: string[]
  setKeywords: (v: string[]) => void
  mustInclude: string[]
  setMustInclude: (v: string[]) => void
  misconceptions: string[]
  setMisconceptions: (v: string[]) => void
  keywordInput: string
  setKeywordInput: (v: string) => void
  mustIncludeInput: string
  setMustIncludeInput: (v: string) => void
  misconceptionInput: string
  setMisconceptionInput: (v: string) => void
  codeConfigs: Array<{ language: string; preCode?: string; exampleInput?: string; exampleOutput?: string; testCases: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }> }>
  setCodeConfigs: (v: any) => void
  newLang: string
  setNewLang: (v: string) => void
  judgeLanguages: Array<[string, any]>
  onCancel: () => void
  onSubmit: (d: QuestionFormData) => Promise<void>
}

export default function Fields(p: Props) {
  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = p.form
  const [isGenerating, setIsGenerating] = useState(false)
  const [promptSource, setPromptSource] = useState<'db' | 'default' | null>(null)
  const [showAISettings, setShowAISettings] = useState(false)
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [aiTechStack, setAiTechStack] = useState<string>('')
  const [aiCodeLanguages, setAiCodeLanguages] = useState<string>('javascript, python')
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false)
  
  const questionType = watch('type')
  const jdText = watch('jdText') || ''
  const currentPrompt = watch('prompt') || ''

  const handleAIGenerateClick = () => {
    // Check if user has already entered content
    const hasContent = currentPrompt.trim().length > 10 || p.options.some(opt => opt.trim().length > 0)
    
    if (hasContent && !showOverwriteConfirm) {
      if (confirm('Generating with AI will replace your current entries. Continue?')) {
        performAIGeneration()
      }
    } else {
      performAIGeneration()
    }
  }

  const performAIGeneration = async () => {
    if (!questionType) {
      alert('Please select a question type first')
      return
    }

    setIsGenerating(true)
    try {
      const techStackArray = aiTechStack.split(',').map(s => s.trim()).filter(Boolean)
      const codeLanguagesArray = aiCodeLanguages.split(',').map(s => s.trim()).filter(Boolean)
      
      const res = await fetch('/api/admin/questions/ai-generate-single-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: questionType,
          jdText: jdText || 'General technical assessment question',
          difficulty: aiDifficulty,
          techStack: techStackArray,
          codeLanguages: codeLanguagesArray.length > 0 ? codeLanguagesArray : ['javascript', 'python'],
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to generate question')
      }

      // Handle streaming response
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullText = ''
      
      if (!reader) {
        throw new Error('Stream not available')
      }

      // Stream the prompt text word by word
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'token') {
                fullText += parsed.content
                // Update prompt with accumulated text
                setValue('prompt', fullText)
              } else if (parsed.type === 'complete') {
                // Final complete data
                const generated = parsed.data
                setPromptSource(parsed.meta?.promptSource === 'db' ? 'db' : 'default')
                
                // Populate remaining fields
                if (generated.title) setValue('title', generated.title)
                if (generated.maxScore) setValue('maxScore', generated.maxScore)
                
                if (generated.options && questionType === 'mcq' && generated.options.length > 0) {
                  // First, clear any previously selected correct answers
                  Array.from(p.correctOptionIndices).forEach(idx => {
                    p.toggleCorrectIndex(idx)
                  })
                  
                  // Ensure we have exactly 4 options (standard for MCQ)
                  const targetCount = Math.max(4, generated.options.length)
                  const currentCount = p.options.length
                  
                  // Add option slots if needed
                  if (currentCount < targetCount) {
                    for (let i = currentCount; i < targetCount; i++) {
                      p.addOption()
                    }
                  }
                  
                  // Remove extra options if we have too many
                  while (p.options.length > targetCount) {
                    p.removeOption(p.options.length - 1)
                  }
                  
                  // Schedule option updates after state has settled
                  setTimeout(() => {
                    // Update all options with generated values
                    for (let i = 0; i < generated.options.length; i++) {
                      p.updateOption(i, generated.options[i])
                    }
                    
                    // Clear any remaining options beyond generated ones
                    for (let i = generated.options.length; i < targetCount; i++) {
                      p.updateOption(i, '')
                    }
                    
                    // Set correct answer
                    if (generated.answerKey) {
                      const answerIdx = generated.options.findIndex((opt: string) => 
                        opt.trim().toLowerCase() === generated.answerKey.trim().toLowerCase()
                      )
                      if (answerIdx >= 0) {
                        p.toggleCorrectIndex(answerIdx)
                      }
                    }
                  }, 150)
                }

                if (generated.rubric) {
                  if (generated.rubric.keywords) p.setKeywords(generated.rubric.keywords)
                  if (generated.rubric.mustInclude) p.setMustInclude(generated.rubric.mustInclude)
                  if (generated.rubric.misconceptions) p.setMisconceptions(generated.rubric.misconceptions)
                }

                if (generated.codeConfigs && questionType === 'code') {
                  p.setCodeConfigs(generated.codeConfigs)
                }
              }
            } catch (e) {
              console.error('Failed to parse stream data:', e)
            }
          }
        }
      }
      
      // Collapse AI settings after successful generation
      setShowAISettings(false)
    } catch (error: any) {
      alert(`Failed to generate question: ${error.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(p.onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Question Type</label>
          <Select value={p.questionType} onValueChange={(value) => setValue('type', value as any)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mcq">Multiple Choice</SelectItem>
              <SelectItem value="short">Short Answer</SelectItem>
              <SelectItem value="scenario">Scenario</SelectItem>
              <SelectItem value="code">Code</SelectItem>
              <SelectItem value="audio">Audio</SelectItem>
              <SelectItem value="ai-interview">AI Interview</SelectItem>
            </SelectContent>
          </Select>
          {errors.type && <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Max Score</label>
          <Input type="number" {...register('maxScore', { valueAsNumber: true })} min="0" />
          {errors.maxScore && <p className="text-red-500 text-sm mt-1">{errors.maxScore.message}</p>}
        </div>
      </div>

      {/* AI Generation Section */}
      {questionType && (
        <Card className="border-2 border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <CardTitle className="text-lg">AI Question Generator</CardTitle>
                {promptSource && (
                  <Badge variant={promptSource === 'db' ? 'default' : 'secondary'} title={promptSource === 'db' ? 'Loaded from database' : 'Using code fallback'}>
                    {promptSource === 'db' ? 'Prompt: DB' : 'Prompt: Default'}
                  </Badge>
                )}
              </div>
              <Button
                type="button"
                variant={showAISettings ? "secondary" : "outline"}
                size="sm"
                onClick={() => setShowAISettings(!showAISettings)}
              >
                {showAISettings ? 'Hide Settings' : 'Show Settings'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {showAISettings && (
              <div className="space-y-3 pb-3 border-b">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Difficulty</label>
                    <Select value={aiDifficulty} onValueChange={(value: any) => setAiDifficulty(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Tech Stack (comma-separated)</label>
                    <Input 
                      value={aiTechStack}
                      onChange={(e) => setAiTechStack(e.target.value)}
                      placeholder="e.g., React, Node.js, MongoDB"
                    />
                  </div>
                  {questionType === 'code' && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Languages (comma-separated)</label>
                      <Input 
                        value={aiCodeLanguages}
                        onChange={(e) => setAiCodeLanguages(e.target.value)}
                        placeholder="e.g., javascript, python"
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Job Description / Context (Optional)</label>
                  <Textarea 
                    {...register('jdText')} 
                    rows={2} 
                    placeholder="Provide job description or context for better AI-generated questions..." 
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Add context about the role or specific requirements to generate more relevant questions
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={handleAIGenerateClick}
                disabled={isGenerating}
                className="flex-1 flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Question...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Question with AI
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              ⚠️ Generating will replace any content you've already entered below
            </p>
          </CardContent>
        </Card>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium">Question Prompt</label>
          {isGenerating ? (
            <Badge variant="secondary" className="text-xs">
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              AI Generating...
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs">Manual Entry</Badge>
          )}
        </div>
        <div className="relative">
          {isGenerating && watch('prompt')?.length === 0 && (
            <div className="absolute inset-0 z-10 bg-background/50 backdrop-blur-sm rounded-md p-3">
              <div className="space-y-2">
                <div className="h-4 w-full rounded-md bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 dark:from-purple-600 dark:via-pink-600 dark:to-blue-600 animate-gradient-x opacity-30" />
                <div className="h-4 w-[95%] rounded-md bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 dark:from-blue-600 dark:via-purple-600 dark:to-pink-600 animate-gradient-x opacity-30" style={{ animationDelay: '0.1s' }} />
                <div className="h-4 w-[90%] rounded-md bg-gradient-to-r from-pink-400 via-blue-400 to-purple-400 dark:from-pink-600 dark:via-blue-600 dark:to-purple-600 animate-gradient-x opacity-30" style={{ animationDelay: '0.2s' }} />
                <div className="h-4 w-[85%] rounded-md bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 dark:from-purple-600 dark:via-pink-600 dark:to-blue-600 animate-gradient-x opacity-30" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          )}
          {(questionType === 'scenario' || questionType === 'mcq') ? (
            <RichTextEditor
              content={watch('prompt') || ''}
              onChange={(html) => setValue('prompt', html)}
              placeholder={isGenerating ? "Generating question..." : "Enter the question prompt manually..."}
            />
          ) : (
            <Textarea 
              {...register('prompt')} 
              rows={4} 
              placeholder={isGenerating ? "Generating question..." : "Enter the question prompt manually..."} 
              className={isGenerating ? "animate-pulse" : ""}
            />
          )}
        </div>
        {errors.prompt && <p className="text-red-500 text-sm mt-1">{errors.prompt.message}</p>}
      </div>

      {p.questionType === 'code' && (
        <div>
          <label className="block text-sm font-medium mb-2">Title</label>
          <Input {...register('title')} placeholder="Enter a short title for the coding problem" />
          {errors.title && <p className="text-red-500 text-sm mt-1">{String(errors.title.message)}</p>}
        </div>
      )}

      {p.questionType === 'mcq' && !p.bulkMcqMode && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Multiple Choice Options</CardTitle>
          </CardHeader>
          <CardContent>
            {isGenerating ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <div className="h-4 w-4 rounded-full bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 dark:from-purple-600 dark:via-pink-600 dark:to-blue-600 animate-gradient-x opacity-40" style={{ animationDelay: `${i * 0.1}s` }} />
                    <div className="h-10 w-full rounded-md bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 dark:from-blue-600 dark:via-purple-600 dark:to-pink-600 animate-gradient-x opacity-30" style={{ animationDelay: `${i * 0.1}s` }} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3 mb-2">
                  <input id="mcq-multi" type="checkbox" checked={p.mcqAllowMultiple} onChange={(e) => p.setMcqAllowMultiple(e.target.checked)} />
                  <label htmlFor="mcq-multi" className="text-sm">Allow multiple correct answers</label>
                </div>
                {p.options.map((option, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    {p.mcqAllowMultiple ? (
                      <input type="checkbox" checked={p.correctOptionIndices.has(index)} onChange={() => p.toggleCorrectIndex(index)} />
                    ) : (
                      <input type="radio" name="mcq-correct" checked={p.correctOptionIndices.has(index)} onChange={() => p.toggleCorrectIndex(index)} />
                    )}
                    <Input value={option} onChange={(e) => p.updateOption(index, e.target.value)} placeholder={`Option ${index + 1}`} />
                    {p.options.length > 1 && (
                      <Button type="button" variant="outline" size="sm" onClick={() => p.removeOption(index)}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {p.form.formState.errors.answerKey && (
                  <p className="text-red-500 text-sm">{String(p.form.formState.errors.answerKey.message)}</p>
                )}
                <Button type="button" variant="outline" onClick={p.addOption}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Option
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {p.questionType === 'mcq' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Bulk MCQ Creator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              <input id="bulk-toggle" type="checkbox" checked={p.bulkMcqMode} onChange={(e) => p.setBulkMcqMode(e.target.checked)} />
              <label htmlFor="bulk-toggle" className="text-sm">Create multiple MCQs</label>
            </div>
            {p.bulkMcqMode && (
              <div className="space-y-6">
                {/* Bulk MCQ List */}
                {p.bulkMcqs.map((mcq, qIdx) => (
                  <div key={`bulk-${qIdx}`} className="border rounded-md p-3 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <label className="block text-sm font-medium mb-2">
                          Prompt {qIdx + 1}
                        </label>
                        <RichTextEditor
                          content={mcq.prompt || ''}
                          onChange={(html) => p.setBulkPrompt(qIdx, html)}
                          placeholder="Enter the question prompt..."
                        />
                      </div>
                      {p.bulkMcqs.length > 1 && (
                        <Button type="button" variant="outline" size="sm" onClick={() => p.removeBulkMcq(qIdx)}>Remove</Button>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                      <input id={`bulk-multi-${qIdx}`} type="checkbox" checked={mcq.allowMultiple} onChange={(e) => p.toggleBulkAllowMultiple(qIdx, e.target.checked)} />
                      <label htmlFor={`bulk-multi-${qIdx}`} className="text-sm">Allow multiple correct answers</label>
                    </div>
                    <div className="space-y-2">
                      {mcq.options.map((opt, optIdx) => (
                        <div key={`opt-${qIdx}-${optIdx}`} className="flex items-center gap-2">
                          {mcq.allowMultiple ? (
                            <input type="checkbox" checked={mcq.correct.has(optIdx)} onChange={() => p.toggleBulkCorrect(qIdx, optIdx)} />
                          ) : (
                            <input type="radio" name={`bulk-correct-${qIdx}`} checked={mcq.correct.has(optIdx)} onChange={() => p.toggleBulkCorrect(qIdx, optIdx)} />
                          )}
                          <Input 
                            value={opt} 
                            onChange={(e) => p.setBulkOption(qIdx, optIdx, e.target.value)} 
                            placeholder={`Option ${optIdx + 1}`}
                          />
                          {mcq.options.length > 1 && (
                            <Button type="button" variant="outline" size="sm" onClick={() => p.removeBulkOption(qIdx, optIdx)}>
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                      <Button type="button" variant="outline" onClick={() => p.addBulkOption(qIdx)}>
                        <Plus className="w-4 h-4 mr-2" /> Add Option
                      </Button>
                    </div>
                  </div>
                ))}
                <Button type="button" onClick={p.addBulkMcq}>
                  <Plus className="w-4 h-4 mr-2" /> Add another MCQ
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {p.questionType === 'code' && (
        <div className="space-y-4">
          <div className="flex gap-2 items-end">
            <div className="w-64">
              <label className="block text-sm font-medium mb-2">Add Language</label>
              <Select onValueChange={(v) => p.setNewLang(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  {p.judgeLanguages.map(([name, id]) => (
                    <SelectItem key={String(id)} value={name.toLowerCase()}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" onClick={() => {
              if (!p.newLang) return
              if (p.codeConfigs.find(c => c.language === p.newLang)) return
              p.setCodeConfigs([...p.codeConfigs, { language: p.newLang, preCode: '', exampleInput: '', exampleOutput: '', testCases: [] }])
              p.setNewLang('')
            }}>Add</Button>
          </div>
          {p.codeConfigs.map((cfg, idx) => (
            <Card key={`${cfg.language}-${idx}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{cfg.language.toUpperCase()}</span>
                  <Button type="button" variant="outline" onClick={() => p.setCodeConfigs(p.codeConfigs.filter((_: any, i: number) => i !== idx))}>Remove</Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-2">Preloaded Code</label>
                  <Textarea value={cfg.preCode || ''} onChange={(e) => {
                    const next = [...p.codeConfigs]
                    next[idx] = { ...cfg, preCode: e.target.value }
                    p.setCodeConfigs(next)
                  }} placeholder={`Starter code for ${cfg.language}`} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-2">Example Input</label>
                    <Textarea value={cfg.exampleInput || ''} onChange={(e) => {
                      const next = [...p.codeConfigs]
                      next[idx] = { ...cfg, exampleInput: e.target.value }
                      p.setCodeConfigs(next)
                    }} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Example Output</label>
                    <Textarea value={cfg.exampleOutput || ''} onChange={(e) => {
                      const next = [...p.codeConfigs]
                      next[idx] = { ...cfg, exampleOutput: e.target.value }
                      p.setCodeConfigs(next)
                    }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium">Test Cases</label>
                    <Button type="button" size="sm" onClick={() => {
                      const next = [...p.codeConfigs]
                      next[idx] = { ...cfg, testCases: [...cfg.testCases, { input: '', expectedOutput: '', isHidden: true }] }
                      p.setCodeConfigs(next)
                    }}>Add Test</Button>
                  </div>
                  <div className="space-y-3">
                    {cfg.testCases.map((tc, tIdx) => (
                      <div key={`tc-${tIdx}`} className="border rounded p-3 space-y-2">
                          <div>
                            <label className="text-xs font-medium">Expected Output</label>
                          <Textarea 
                            value={tc.expectedOutput || ''} 
                            onChange={(e) => {
                              const next = [...p.codeConfigs]
                              const cases = [...cfg.testCases]
                              cases[tIdx] = { ...tc, expectedOutput: e.target.value }
                              next[idx] = { ...cfg, testCases: cases }
                              p.setCodeConfigs(next)
                            }} 
                            placeholder="Expected output for this test case (e.g., [0, 1] or true)"
                            rows={2}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs">Hidden</label>
                          <input type="checkbox" checked={!!tc.isHidden} onChange={(e) => {
                            const next = [...p.codeConfigs]
                            const cases = [...cfg.testCases]
                            cases[tIdx] = { ...tc, isHidden: e.target.checked }
                            next[idx] = { ...cfg, testCases: cases }
                            p.setCodeConfigs(next)
                          }} />
                          <Button type="button" variant="outline" size="sm" onClick={() => {
                            const next = [...p.codeConfigs]
                            next[idx] = { ...cfg, testCases: cfg.testCases.filter((_, i) => i !== tIdx) }
                            p.setCodeConfigs(next)
                          }}>Remove</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {p.questionType === 'ai-interview' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">AI Interview Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Interview Type</label>
              <Select 
                value={(p.form.getValues as any)('aiInterviewConfig')?.interviewType || 'mixed'} 
                onValueChange={(value) => {
                  const current = (p.form.getValues as any)('aiInterviewConfig') || {}
                  ;(setValue as any)('aiInterviewConfig', { ...current, interviewType: value })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="behavioral">Behavioral</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
              {(errors as any).aiInterviewConfig?.interviewType && (
                <p className="text-red-500 text-sm mt-1">{String((errors as any).aiInterviewConfig.interviewType.message)}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
              <Select 
                value={String((p.form.getValues as any)('aiInterviewConfig')?.durationMinutes || 5)} 
                onValueChange={(value) => {
                  const current = (p.form.getValues as any)('aiInterviewConfig') || {}
                  ;(setValue as any)('aiInterviewConfig', { ...current, durationMinutes: parseInt(value) })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((mins) => (
                    <SelectItem key={mins} value={String(mins)}>{mins} minutes</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(errors as any).aiInterviewConfig?.durationMinutes && (
                <p className="text-red-500 text-sm mt-1">{String((errors as any).aiInterviewConfig.durationMinutes.message)}</p>
              )}
            </div>

            {(p.form.getValues as any)('aiInterviewConfig')?.interviewType === 'custom' && (
              <div>
                <label className="block text-sm font-medium mb-2">Custom Prompt</label>
                <Textarea 
                  value={(p.form.getValues as any)('aiInterviewConfig')?.customPrompt || ''}
                  onChange={(e) => {
                    const current = (p.form.getValues as any)('aiInterviewConfig') || {}
                    ;(setValue as any)('aiInterviewConfig', { ...current, customPrompt: e.target.value })
                  }}
                  rows={4}
                  placeholder="Enter custom instructions for the AI interviewer..."
                />
                {(errors as any).aiInterviewConfig?.customPrompt && (
                  <p className="text-red-500 text-sm mt-1">{String((errors as any).aiInterviewConfig.customPrompt.message)}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Grading Rubric</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Keywords to Look For</label>
            <div className="flex gap-2 mb-2">
              <Input value={p.keywordInput} onChange={(e) => p.setKeywordInput(e.target.value)} placeholder="Enter keyword" onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), p.setKeywords([...p.keywords, p.keywordInput.trim()]), p.setKeywordInput(''))} />
              <Button type="button" onClick={() => { if (p.keywordInput.trim()) { p.setKeywords([...p.keywords, p.keywordInput.trim()]); p.setKeywordInput('') } }}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.keywords.map((keyword, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                  {keyword}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => p.setKeywords(p.keywords.filter((_, i) => i !== index))} />
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Must Include Phrases</label>
            <div className="flex gap-2 mb-2">
              <Input value={p.mustIncludeInput} onChange={(e) => p.setMustIncludeInput(e.target.value)} placeholder="Enter phrase that must be included" onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), p.setMustInclude([...p.mustInclude, p.mustIncludeInput.trim()]), p.setMustIncludeInput(''))} />
              <Button type="button" onClick={() => { if (p.mustIncludeInput.trim()) { p.setMustInclude([...p.mustInclude, p.mustIncludeInput.trim()]); p.setMustIncludeInput('') } }}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.mustInclude.map((phrase, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                  {phrase}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => p.setMustInclude(p.mustInclude.filter((_, i) => i !== index))} />
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Common Misconceptions</label>
            <div className="flex gap-2 mb-2">
              <Input value={p.misconceptionInput} onChange={(e) => p.setMisconceptionInput(e.target.value)} placeholder="Enter common misconception" onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), p.setMisconceptions([...p.misconceptions, p.misconceptionInput.trim()]), p.setMisconceptionInput(''))} />
              <Button type="button" onClick={() => { if (p.misconceptionInput.trim()) { p.setMisconceptions([...p.misconceptions, p.misconceptionInput.trim()]); p.setMisconceptionInput('') } }}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.misconceptions.map((misconception, index) => (
                <Badge key={index} variant="destructive" className="flex items-center gap-1">
                  {misconception}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => p.setMisconceptions(p.misconceptions.filter((_, i) => i !== index))} />
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button className="text-[var(--black)]" type="button" variant="outline" onClick={p.onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : p.question ? 'Update Question' : 'Create Question'}</Button>
      </div>
    </form>
  )
}


