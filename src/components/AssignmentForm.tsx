'use client'

import Fields from './assignment-form/Fields'
import { useAssignmentForm } from './assignment-form/useAssignmentForm'
import type { AssignmentFormData } from './assignment-form/schema'

interface AssignmentFormProps {
  assignment?: any
  onSuccess: () => void
  onCancel: () => void
}

export default function AssignmentForm({ assignment, onSuccess, onCancel }: AssignmentFormProps) {
  const hook = useAssignmentForm({ assignment, onSuccess })

  return (
    <Fields
      form={hook.form}
      assignment={assignment}
      onCancel={onCancel}
      onSubmit={hook.onSubmit}
      selectedQuestions={hook.selectedQuestions}
      selectedUsers={hook.selectedUsers}
      setQuestionSearch={hook.setQuestionSearch}
      questionSearch={hook.questionSearch}
      setUserSearch={hook.setUserSearch}
      userSearch={hook.userSearch}
      questions={hook.questions}
      availableUsers={hook.availableUsers}
      filteredQuestions={hook.filteredQuestions}
      filteredUsers={hook.filteredUsers}
      toggleQuestion={hook.toggleQuestion}
      toggleUser={hook.toggleUser}
      removeQuestion={hook.removeQuestion}
      removeUser={hook.removeUser}
      getQuestionTypeColor={hook.getQuestionTypeColor}
    />
  )
}
