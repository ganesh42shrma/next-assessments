'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Edit, Save, X } from 'lucide-react'
// Toast functionality - using simple alert for now

interface Prompt {
  _id: string
  type: string
  title: string
  description?: string
  prompt: string
  variables: string[]
  isActive: boolean
  version: number
}

const PROMPT_TYPES = [
  { type: 'question_generation_mcq', title: 'Question Generation - MCQ', description: 'Prompt for generating multiple-choice questions' },
  { type: 'question_generation_short', title: 'Question Generation - Short Answer', description: 'Prompt for generating short answer questions' },
  { type: 'question_generation_scenario', title: 'Question Generation - Scenario', description: 'Prompt for generating scenario questions' },
  { type: 'question_generation_code', title: 'Question Generation - Code', description: 'Prompt for generating coding questions' },
  { type: 'question_generation_audio', title: 'Question Generation - Audio', description: 'Prompt for generating audio questions' },
  { type: 'grading_prompt', title: 'Grading Prompt', description: 'Prompt for grading student answers' },
  { type: 'overall_feedback_prompt', title: 'Overall Feedback Prompt', description: 'Prompt for generating overall assessment feedback' },
  { type: 'ai_interview_technical', title: 'AI Interview - Technical', description: 'System prompt for technical AI interviews' },
  { type: 'ai_interview_behavioral', title: 'AI Interview - Behavioral', description: 'System prompt for behavioral AI interviews' },
  { type: 'ai_interview_mixed', title: 'AI Interview - Mixed', description: 'System prompt for mixed AI interviews' },
  { type: 'ai_interview_feedback', title: 'AI Interview Feedback', description: 'Prompt for generating AI interview feedback' },
]

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [loading, setLoading] = useState(true)
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null)
  const [editForm, setEditForm] = useState({ prompt: '', title: '', description: '' })
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const toast = (options: { title: string; description?: string; variant?: 'default' | 'destructive' }) => {
    const message = options.description ? `${options.title}: ${options.description}` : options.title
    alert(message)
  }

  useEffect(() => {
    fetchPrompts()
  }, [])

  const fetchPrompts = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/prompts')
      if (!res.ok) throw new Error('Failed to fetch prompts')
      const data = await res.json()
      setPrompts(data.prompts || [])
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to load prompts',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (prompt: Prompt) => {
    setEditingPrompt(prompt)
    setEditForm({
      prompt: prompt.prompt,
      title: prompt.title,
      description: prompt.description || '',
    })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!editingPrompt) return

    try {
      const res = await fetch(`/api/admin/prompts/${editingPrompt.type}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editForm.title,
          description: editForm.description,
          prompt: editForm.prompt,
        }),
      })

      if (!res.ok) throw new Error('Failed to update prompt')

      toast({
        title: 'Success',
        description: 'Prompt updated successfully',
      })

      setIsDialogOpen(false)
      setEditingPrompt(null)
      fetchPrompts()
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update prompt',
        variant: 'destructive',
      })
    }
  }

  const getPromptByType = (type: string) => {
    return prompts.find(p => p.type === type)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading prompts...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold hr-text-primary">LLM Prompt Management</h1>
        <p className="hr-text-secondary mt-2">Manage all prompts used for AI question generation, grading, and feedback.</p>
      </div>

      <div className="grid gap-4">
        {PROMPT_TYPES.map(({ type, title, description }) => {
          const prompt = getPromptByType(type)
          const hasPrompt = !!prompt

          return (
            <Card key={type} className="hr-card">
              <CardHeader className="hr-card-header">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg hr-text-primary">{title}</CardTitle>
                    <CardDescription className="mt-2 hr-text-secondary">
                      {description}
                      {prompt && (
                        <div className="mt-2 flex items-center gap-2">
                          <Badge variant={prompt.isActive ? 'default' : 'secondary'}>
                            {prompt.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <span className="text-xs">Version {prompt.version}</span>
                        </div>
                      )}
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    style={{ background: 'var(--black)', color: 'var(--black-foreground)' }}
                    onClick={() => {
                      if (prompt) {
                        handleEdit(prompt)
                      } else {
                        // Create new prompt
                        setEditingPrompt({
                          _id: '',
                          type,
                          title,
                          description: description || '',
                          prompt: '',
                          variables: [],
                          isActive: true,
                          version: 1,
                        } as Prompt)
                        setEditForm({ prompt: '', title, description: description || '' })
                        setIsDialogOpen(true)
                      }
                    }}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    {hasPrompt ? 'Edit' : 'Create'}
                  </Button>
                </div>
              </CardHeader>
              {prompt && (
                <CardContent className="hr-text-secondary">
                  <div className="mt-2">
                    <p className="text-sm font-medium hr-text-primary mb-1">Current Prompt Preview:</p>
                    <pre className="text-xs dark:bg-[#1e293b] dark:text-[#e2e8f0] bg-[#e0e7ff] text-[#1e293b] p-3 rounded overflow-x-auto max-h-32 overflow-y-auto border border-border font-mono whitespace-pre-wrap">
                      {prompt.prompt.substring(0, 300)}
                      {prompt.prompt.length > 300 && '...'}
                    </pre>
                  </div>
                  {prompt.variables && prompt.variables.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium hr-text-primary mb-1">Variables:</p>
                      <div className="flex flex-wrap gap-1">
                        {prompt.variables.map((v, i) => (
                          <Badge key={i} variant="outline">{v}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Prompt</DialogTitle>
            <DialogDescription>
              {editingPrompt?.type ? `Editing: ${PROMPT_TYPES.find(p => p.type === editingPrompt.type)?.title}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="prompt">Prompt</Label>
              <Textarea
                id="prompt"
                value={editForm.prompt}
                onChange={(e) => setEditForm({ ...editForm, prompt: e.target.value })}
                className="mt-2 font-mono text-sm bg-background text-foreground"
                rows={20}
                placeholder="Enter the prompt template. Use {{variableName}} for variables."
              />
              <p className="text-xs text-muted-foreground mt-1">
                Use {`{{variableName}}`} syntax for variables. Available variables depend on the prompt type.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSave} style={{ background: 'var(--black)', color: 'var(--black-foreground)' }}>
                <Save className="w-4 h-4 mr-2" />
                Save Prompt
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

