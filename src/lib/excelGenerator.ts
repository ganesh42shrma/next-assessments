import * as XLSX from 'xlsx'
import { SubmissionWithDetails } from '@/types/grading'

export function generateExcelReport(submissions: SubmissionWithDetails[]): Buffer {
  // Create workbook
  const workbook = XLSX.utils.book_new()

  // Summary sheet
  const summaryData = [
    ['Assessment Results Summary'],
    [],
    ['Total Submissions', submissions.length],
    ['Average Score', submissions.length > 0 
      ? (submissions.reduce((sum, s) => sum + s.totalScore, 0) / submissions.length).toFixed(2)
      : 0
    ],
    ['Average Percentage', submissions.length > 0 && submissions[0].maxTotalScore > 0
      ? Math.round((submissions.reduce((sum, s) => sum + s.totalScore, 0) / submissions.length / submissions[0].maxTotalScore) * 100)
      : 0
    ],
    [],
  ]

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')

  // Individual results sheet
  const resultsData: any[][] = [
    ['Name', 'Email', 'Assessment', 'Score', 'Max Score', 'Percentage', 'Submitted Date', 'Status'],
  ]

  submissions.forEach(submission => {
    const percentage = submission.maxTotalScore > 0
      ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
      : 0
    const submittedDate = submission.submittedAt 
      ? new Date(submission.submittedAt).toLocaleDateString()
      : 'Not submitted'
    const status = submission.submittedAt ? 'Submitted' : 'Draft'

    resultsData.push([
      submission.user.name,
      submission.user.email,
      submission.assignment.title,
      submission.totalScore,
      submission.maxTotalScore,
      percentage,
      submittedDate,
      status,
    ])
  })

  const resultsSheet = XLSX.utils.aoa_to_sheet(resultsData)
  XLSX.utils.book_append_sheet(workbook, resultsSheet, 'Results')

  // Detailed breakdown sheet
  const detailedData: any[][] = [
    ['Name', 'Email', 'Assessment', 'Question #', 'Question Type', 'Question Prompt', 'Answer', 'Score', 'Max Score', 'Correctness', 'Rationale'],
  ]

  submissions.forEach(submission => {
    submission.responses.forEach((response, index) => {
      const question = (submission as any).questions?.[index] || {}
      const truncatedAnswer = response.answer.length > 200 
        ? response.answer.substring(0, 200) + '...' 
        : response.answer
      const truncatedPrompt = (question.prompt || '').length > 200
        ? (question.prompt || '').substring(0, 200) + '...'
        : (question.prompt || '')

      detailedData.push([
        submission.user.name,
        submission.user.email,
        submission.assignment.title,
        index + 1,
        question.type || 'Unknown',
        truncatedPrompt,
        truncatedAnswer,
        response.score,
        question.maxScore || 0,
        response.aiFeedback?.correctness || 'N/A',
        response.aiFeedback?.rationale || '',
      ])
    })
  })

  const detailedSheet = XLSX.utils.aoa_to_sheet(detailedData)
  XLSX.utils.book_append_sheet(workbook, detailedSheet, 'Detailed Breakdown')

  // Generate buffer
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
  return buffer
}

