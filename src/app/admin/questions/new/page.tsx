'use client'

import { useRouter } from 'next/navigation'
import QuestionForm from '@/components/QuestionForm'
 

export default function NewQuestionPage() {
  const router = useRouter()

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold hr-text-primary">Create New Question</h1>
        <p className="hr-text-secondary">Fill out the details below to add a new question.</p>
      </div>

      {/* Scoped scroll area for this page only */}
      <div className="hr-card p-4 rounded-md border hr-border max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 pb-24 scrollbar-hidden">
        <QuestionForm
          question={null}
          onSuccess={() => {
            router.push('/admin/questions')
          }}
          onCancel={() => {
            router.push('/admin/questions')
          }}
        />
      </div>
    </div>
  )
}


