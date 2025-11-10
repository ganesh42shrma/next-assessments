'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { X, Search } from 'lucide-react'
import { UseFormReturn } from 'react-hook-form'
import { useState } from 'react'
import { AssignmentFormData } from './schema'
import { HTMLContent } from '@/components/ui/html-content'
import { HTMLContentPreview } from '@/components/ui/html-content-preview'
import { formatPromptPreview } from '@/utils/promptFormatter'

function StepHeader({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center justify-between rounded-md border p-3 bg-muted/40">
      {[
        { id: 1, label: 'Assignment Details' },
        { id: 2, label: 'Select Questions' },
        { id: 3, label: 'Assign Users' },
      ].map((s) => (
        <div key={s.id} className={`flex-1 flex items-center gap-2 ${step === s.id ? 'font-semibold' : 'text-muted-foreground'}`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm ${step >= (s.id as 1 | 2 | 3) ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{s.id}</div>
          <span className="hidden sm:inline">{s.label}</span>
        </div>
      ))}
    </div>
  )
}

interface Props {
  form: UseFormReturn<AssignmentFormData>
  assignment?: any
  onCancel: () => void
  onSubmit: (data: AssignmentFormData) => Promise<void>
  selectedQuestions: string[]
  selectedUsers: string[]
  setQuestionSearch: (s: string) => void
  questionSearch: string
  setUserSearch: (s: string) => void
  userSearch: string
  questions: any[]
  availableUsers: any[]
  filteredQuestions: any[]
  filteredUsers: any[]
  toggleQuestion: (id: string) => void
  toggleUser: (id: string) => void
  removeQuestion: (id: string) => void
  removeUser: (id: string) => void
  getQuestionTypeColor: (t: string) => string
}

export default function Fields(props: Props) {
  const { form: { register, handleSubmit, trigger, formState: { errors, isSubmitting } }, assignment, onCancel, onSubmit } = props
  const [step, setStep] = useState<1 | 2 | 3>(1)

  const goNext = async () => {
    if (step === 1) {
      const valid = await trigger([ 'title', 'duration' ])
      if (!valid) return
      setStep(2)
      return
    }
    if (step === 2) {
      if (props.selectedQuestions.length === 0) {
         
        alert('Please select at least one question')
        return
      }
      setStep(3)
      return
    }
  }

  const goBack = () => setStep(prev => (prev === 1 ? 1 : (prev - 1) as 1 | 2 | 3))

  const toLocalInputValue = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0')
    const yyyy = date.getFullYear()
    const mm = pad(date.getMonth() + 1)
    const dd = pad(date.getDate())
    const hh = pad(date.getHours())
    const mi = pad(date.getMinutes())
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`
  }

  const minExpiry = toLocalInputValue(new Date())

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <StepHeader step={step} />

      {step === 1 && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Assignment Title</label>
          <Input {...register('title')} placeholder="Enter assignment title" />
          {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
          <Input type="number" {...register('duration', { valueAsNumber: true })} min="1" max="480" />
          {errors.duration && <p className="text-red-500 text-sm mt-1">{errors.duration.message}</p>}
        </div>
      </div>

      )}

      {step === 1 && (
      <div>
        <label className="block text-sm font-medium mb-2">Description (Optional)</label>
        <Textarea {...register('description')} rows={3} placeholder="Enter assignment description" />
      </div>

      )}

      {step === 1 && (
      <div>
        <label className="block text-sm font-medium mb-2">Expiry Date (Optional)</label>
        <Input type="datetime-local" min={minExpiry} {...register('expiresAt', { valueAsDate: true })} />
        {errors.expiresAt && <p className="text-red-500 text-sm mt-1">{String(errors.expiresAt.message)}</p>}
      </div>

      )}

      {step === 2 && (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Select Questions ({props.selectedQuestions.length}/5)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input placeholder="Search questions..." value={props.questionSearch} onChange={(e) => props.setQuestionSearch(e.target.value)} className="pl-10" />
            </div>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {props.filteredQuestions.map((question) => (
              <div key={question._id} className={`p-3 border rounded-lg cursor-pointer transition-colors ${props.selectedQuestions.includes(question._id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`} onClick={(e) => {
                if (e.target === e.currentTarget || (e.target as HTMLElement).closest('.flex-1')) props.toggleQuestion(question._id)
              }}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className={props.getQuestionTypeColor(question.type)}>{question.type.toUpperCase()}</Badge>
                      <span className="text-sm text-gray-600">Score: {question.maxScore}</span>
                    </div>
                    <div className="text-sm text-muted-foreground line-clamp-3">
                      <HTMLContentPreview content={question.prompt || ''} maxLength={150} />
                    </div>
                  </div>
                  <Checkbox
                    checked={props.selectedQuestions.includes(question._id)}
                    onCheckedChange={() => props.toggleQuestion(question._id)}
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  />
                </div>
              </div>
            ))}
          </div>
          {props.selectedQuestions.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium text-sm mb-2">Selected Questions:</h4>
              <div className="flex flex-wrap gap-2">
                {props.selectedQuestions.map((questionId) => {
                  const q = props.questions.find(q => q._id === questionId)
                  return q ? (
                    <Badge key={questionId} variant="secondary" className="flex items-center gap-1">
                      {formatPromptPreview(q.prompt || '', 30)}...
                      <X className="w-3 h-3 cursor-pointer" onClick={() => props.removeQuestion(questionId)} />
                    </Badge>
                  ) : null
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      )}

      {step === 3 && (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Assign to Users ({props.selectedUsers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input placeholder="Search users..." value={props.userSearch} onChange={(e) => props.setUserSearch(e.target.value)} className="pl-10" />
            </div>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {props.filteredUsers.map((user) => (
              <div key={user._id} className={`p-3 border rounded-lg cursor-pointer transition-colors ${props.selectedUsers.includes(user._id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`} onClick={(e) => {
                if (e.target === e.currentTarget || !(e.target as HTMLElement).closest('input')) props.toggleUser(user._id)
              }}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-gray-600">{user.email}</p>
                    <Badge variant="outline" className="text-xs">{user.role}</Badge>
                  </div>
                  <Checkbox
                    checked={props.selectedUsers.includes(user._id)}
                    onCheckedChange={() => props.toggleUser(user._id)}
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  />
                </div>
              </div>
            ))}
          </div>
          {props.selectedUsers.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium text-sm mb-2">Selected Users:</h4>
              <div className="flex flex-wrap gap-2">
                {props.selectedUsers.map((userId) => {
                  const user = props.availableUsers.find(u => u._id === userId)
                  return user ? (
                    <Badge key={userId} variant="secondary" className="flex items-center gap-1">
                      {user.name}
                      <X className="w-3 h-3 cursor-pointer" onClick={() => props.removeUser(userId)} />
                    </Badge>
                  ) : null
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      )}

      <div className="flex justify-between gap-3">
        <div>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        </div>
        <div className="flex gap-3">
          {step > 1 && (
            <Button type="button" variant="secondary" onClick={goBack}>Back</Button>
          )}
          {step < 3 && (
            <Button type="button" onClick={goNext}>Next</Button>
          )}
          {step === 3 && (
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : assignment ? 'Update Assignment' : 'Create Assignment'}</Button>
          )}
        </div>
      </div>
    </form>
  )
}


