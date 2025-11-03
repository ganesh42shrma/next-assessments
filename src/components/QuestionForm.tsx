'use client'

import Fields from './question-form/Fields'
import { useQuestionForm } from './question-form/useQuestionForm'

interface QuestionFormProps {
  question?: any
  onSuccess: () => void
  onCancel: () => void
}

export default function QuestionForm({ question, onSuccess, onCancel }: QuestionFormProps) {
  const h = useQuestionForm({ question, onSuccess })

  return (
    <Fields
      form={h.form}
      question={question}
      questionType={h.questionType}
      options={h.options}
      mcqAllowMultiple={h.mcqAllowMultiple}
      correctOptionIndices={h.correctOptionIndices}
      setMcqAllowMultiple={h.setMcqAllowMultiple}
      addOption={h.addOption}
      removeOption={h.removeOption}
      updateOption={h.updateOption}
      toggleCorrectIndex={h.toggleCorrectIndex}
      bulkMcqMode={h.bulkMcqMode}
      setBulkMcqMode={h.setBulkMcqMode}
      bulkMcqs={h.bulkMcqs}
      addBulkMcq={h.addBulkMcq}
      removeBulkMcq={h.removeBulkMcq}
      setBulkPrompt={h.setBulkPrompt}
      addBulkOption={h.addBulkOption}
      removeBulkOption={h.removeBulkOption}
      setBulkOption={h.setBulkOption}
      toggleBulkAllowMultiple={h.toggleBulkAllowMultiple}
      toggleBulkCorrect={h.toggleBulkCorrect}
      keywords={h.keywords}
      setKeywords={h.setKeywords}
      mustInclude={h.mustInclude}
      setMustInclude={h.setMustInclude}
      misconceptions={h.misconceptions}
      setMisconceptions={h.setMisconceptions}
      keywordInput={h.keywordInput}
      setKeywordInput={h.setKeywordInput}
      mustIncludeInput={h.mustIncludeInput}
      setMustIncludeInput={h.setMustIncludeInput}
      misconceptionInput={h.misconceptionInput}
      setMisconceptionInput={h.setMisconceptionInput}
      codeConfigs={h.codeConfigs}
      setCodeConfigs={h.setCodeConfigs}
      newLang={h.newLang}
      setNewLang={h.setNewLang}
      judgeLanguages={h.judgeLanguages}
      onCancel={onCancel}
      onSubmit={h.onSubmit}
    />
  )
}
