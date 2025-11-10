import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import { logError, logInfo } from '@/lib/logging'
import type { SubmissionWithDetails } from '@/types/grading'

// Helper function to wrap text
function wrapText(
  text: string,
  font: any,
  size: number,
  maxWidth: number
): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let currentLine = ''

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word
    const textWidth = font.widthOfTextAtSize(testLine, size)

    if (textWidth > maxWidth && currentLine) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = testLine
    }
  }

  if (currentLine) {
    lines.push(currentLine)
  }

  return lines
}

// Draw a box/rectangle
function drawBox(
  page: any,
  x: number,
  y: number,
  width: number,
  height: number,
  color: any,
  fillColor?: any
) {
  if (fillColor) {
    page.drawRectangle({
      x,
      y: y - height,
      width,
      height,
      color: fillColor,
    })
  }
  page.drawRectangle({
    x,
    y: y - height,
    width,
    height,
    borderColor: color,
    borderWidth: 1,
  })
}

export async function generateAssessmentReport(submission: SubmissionWithDetails): Promise<Buffer> {
  try {
    logInfo('Creating enhanced PDF with pdf-lib...')
    
    // Create a new PDF document
    const pdfDoc = await PDFDocument.create()
    
    // Embed fonts
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    // Color palette
    const colors = {
      primary: rgb(0.1, 0.1, 0.1),
      secondary: rgb(0.3, 0.3, 0.3),
      accent: rgb(0.2, 0.4, 0.8),
      success: rgb(0.2, 0.7, 0.3),
      warning: rgb(0.9, 0.6, 0.1),
      danger: rgb(0.8, 0.2, 0.2),
      lightGray: rgb(0.95, 0.95, 0.95),
      border: rgb(0.8, 0.8, 0.8),
      text: rgb(0.1, 0.1, 0.1),
      muted: rgb(0.5, 0.5, 0.5),
    }
    
    // Add a page
    let page = pdfDoc.addPage([595, 842]) // A4 size in points
    const { width, height } = page.getSize()
    let yPosition = height - 40
    const margin = 50
    const contentWidth = width - (margin * 2)
    
    // Helper function to draw text with wrapping
    const drawText = (
      text: string,
      size: number,
      isBold = false,
      color = colors.text,
      x = margin,
      maxW = contentWidth
    ) => {
      const selectedFont = isBold ? boldFont : font
      const lines = wrapText(text, selectedFont, size, maxW)
      
      for (const line of lines) {
        // Check if we need a new page
        if (yPosition < 60) {
          page = pdfDoc.addPage([595, 842])
          yPosition = height - 40
        }
        
        page.drawText(line, {
          x,
          y: yPosition,
          size,
          font: selectedFont,
          color,
        })
        yPosition -= size + 4
      }
    }
    
    // Draw section header with background
    const drawSectionHeader = (title: string, size = 16) => {
      if (yPosition < 80) {
        page = pdfDoc.addPage([595, 842])
        yPosition = height - 40
      }
      
      // Draw background box
      const headerHeight = size + 12
      drawBox(page, margin, yPosition + headerHeight, contentWidth, headerHeight, colors.border, colors.lightGray)
      
      // Draw title
      page.drawText(title, {
        x: margin + 8,
        y: yPosition + 8,
        size,
        font: boldFont,
        color: colors.primary,
      })
      
      yPosition -= headerHeight + 10
    }
    
    // Draw info box
    const drawInfoBox = (items: Array<{ label: string; value: string }>, title?: string) => {
      if (yPosition < 100) {
        page = pdfDoc.addPage([595, 842])
        yPosition = height - 40
      }
      
      const boxHeight = (items.length * 18) + (title ? 25 : 10)
      const boxY = yPosition + boxHeight
      
      // Draw box
      drawBox(page, margin, boxY, contentWidth, boxHeight, colors.border, colors.lightGray)
      
      let currentY = yPosition + (title ? 20 : 5)
      
      if (title) {
        page.drawText(title, {
          x: margin + 8,
          y: currentY,
          size: 12,
          font: boldFont,
          color: colors.primary,
        })
        currentY -= 18
      }
      
      items.forEach((item) => {
        page.drawText(`${item.label}:`, {
          x: margin + 12,
          y: currentY,
          size: 10,
          font: boldFont,
          color: colors.secondary,
        })
        
        const labelWidth = boldFont.widthOfTextAtSize(`${item.label}: `, 10)
        const valueLines = wrapText(item.value, font, 10, contentWidth - labelWidth - 20)
        
        valueLines.forEach((line, idx) => {
          page.drawText(line, {
            x: margin + 12 + labelWidth,
            y: currentY - (idx * 14),
            size: 10,
            font: font,
            color: colors.text,
          })
        })
        
        currentY -= Math.max(14, valueLines.length * 14) + 4
      })
      
      yPosition = currentY - 10
    }
    
    // ========== HEADER ==========
    // Draw header with background
    const headerHeight = 60
    drawBox(page, 0, height, width, headerHeight, colors.primary, colors.primary)
    
    page.drawText('ASSESSMENT REPORT', {
      x: margin,
      y: height - 35,
      size: 24,
      font: boldFont,
      color: rgb(1, 1, 1), // White
    })
    
    yPosition = height - headerHeight - 30
    
    // ========== CANDIDATE INFORMATION ==========
    drawSectionHeader('Candidate Information')
    
    const candidateInfo = [
      { label: 'Name', value: submission.user?.name || 'N/A' },
      { label: 'Email', value: submission.user?.email || 'N/A' },
      { label: 'Assessment', value: submission.assignment?.title || 'N/A' },
      { label: 'Duration', value: `${submission.assignment?.duration || 0} minutes` },
      { label: 'Submitted', value: submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : 'Not submitted' },
      { label: 'Started', value: submission.startedAt ? new Date(submission.startedAt).toLocaleString() : 'N/A' },
    ]
    
    if ((submission as any).resultsPublished !== undefined) {
      candidateInfo.push({
        label: 'Results Status',
        value: (submission as any).resultsPublished ? 'Published' : 'Not Published',
      })
      if ((submission as any).resultsPublishedAt) {
        candidateInfo.push({
          label: 'Published On',
          value: new Date((submission as any).resultsPublishedAt).toLocaleString(),
        })
      }
    }
    
    drawInfoBox(candidateInfo)
    yPosition -= 10
    
    // ========== OVERALL PERFORMANCE ==========
    drawSectionHeader('Overall Performance')
    
    const percentage = submission.maxTotalScore > 0
      ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
      : 0
    
    // Score box with color coding - store RGB values separately
    let scoreColorRgb: { r: number; g: number; b: number }
    if (percentage >= 80) {
      scoreColorRgb = { r: 0.2, g: 0.7, b: 0.3 } // success green
    } else if (percentage >= 60) {
      scoreColorRgb = { r: 0.9, g: 0.6, b: 0.1 } // warning orange
    } else {
      scoreColorRgb = { r: 0.8, g: 0.2, b: 0.2 } // danger red
    }
    
    const scoreColor = rgb(scoreColorRgb.r, scoreColorRgb.g, scoreColorRgb.b)
    const scoreBoxHeight = 50
    const scoreBoxY = yPosition + scoreBoxHeight
    
    // Create a lighter version of the color for the fill
    const fillColor = rgb(
      Math.min(1, scoreColorRgb.r + 0.7),
      Math.min(1, scoreColorRgb.g + 0.7),
      Math.min(1, scoreColorRgb.b + 0.7)
    )
    drawBox(page, margin, scoreBoxY, contentWidth, scoreBoxHeight, scoreColor, fillColor)
    
    page.drawText('Total Score', {
      x: margin + 15,
      y: yPosition + 30,
      size: 12,
      font: boldFont,
      color: colors.text,
    })
    
    page.drawText(`${submission.totalScore} / ${submission.maxTotalScore}`, {
      x: margin + 15,
      y: yPosition + 15,
      size: 20,
      font: boldFont,
      color: scoreColor,
    })
    
    page.drawText(`(${percentage}%)`, {
      x: margin + 200,
      y: yPosition + 15,
      size: 16,
      font: boldFont,
      color: scoreColor,
    })
    
    yPosition -= scoreBoxHeight + 15
    
    // ========== OVERALL FEEDBACK ==========
    if (submission.overallFeedback) {
      drawSectionHeader('Candidate Assessment & Hiring Evaluation')
      
      const feedbackItems: Array<{ label: string; value: string }> = []
      
      // HR Summary (for HR/Admin view)
      if ((submission.overallFeedback as any).hrSummary) {
        feedbackItems.push({
          label: 'Overall Assessment',
          value: (submission.overallFeedback as any).hrSummary,
        })
      } else if (submission.overallFeedback.userFeedback) {
        feedbackItems.push({
          label: 'Overall Feedback',
          value: submission.overallFeedback.userFeedback,
        })
      }
      
      // Overall Score
      if ((submission.overallFeedback as any).overallScore !== undefined) {
        feedbackItems.push({
          label: 'Assessment Score',
          value: `${(submission.overallFeedback as any).overallScore}%`,
        })
      }
      
      if (feedbackItems.length > 0) {
        drawInfoBox(feedbackItems, 'Assessment Summary')
        yPosition -= 10
      }
      
      // Strengths
      if (submission.overallFeedback.strengths && submission.overallFeedback.strengths.length > 0) {
        drawText('Key Strengths & Competencies:', 11, true, colors.success)
        submission.overallFeedback.strengths.forEach((strength) => {
          drawText(`  • ${strength}`, 10, false, colors.text, margin + 10)
        })
        yPosition -= 5
      }
      
      // Weaknesses
      if (submission.overallFeedback.weaknesses && submission.overallFeedback.weaknesses.length > 0) {
        drawText('Areas of Concern & Development Needs:', 11, true, colors.warning)
        submission.overallFeedback.weaknesses.forEach((weakness) => {
          drawText(`  • ${weakness}`, 10, false, colors.text, margin + 10)
        })
        yPosition -= 5
      }
      
      // Recommendations
      if (submission.overallFeedback.recommendations && submission.overallFeedback.recommendations.length > 0) {
        drawText('Hiring Recommendations & Next Steps:', 11, true, colors.accent)
        submission.overallFeedback.recommendations.forEach((rec) => {
          drawText(`  • ${rec}`, 10, false, colors.text, margin + 10)
        })
        yPosition -= 10
      }
    }
    
    // ========== QUESTION BREAKDOWN ==========
    drawSectionHeader('Question-by-Question Breakdown')
    
    if (submission.responses && submission.responses.length > 0) {
      submission.responses.forEach((response, index) => {
        // Check if we need a new page
        if (yPosition < 200) {
          page = pdfDoc.addPage([595, 842])
          yPosition = height - 40
        }
        
        // Question header box
        const questionHeaderHeight = 35
        const questionHeaderY = yPosition + questionHeaderHeight
        
        // Get question details if available
        const question = (submission.assignment?.questions as any)?.find((q: any) => 
          q._id?.toString() === response.questionId?.toString()
        ) || (response as any).question
        
        const questionType = question?.type || 'unknown'
        const maxScore = question?.maxScore || 0
        const score = response.score || 0
        const questionPercentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
        const questionScoreColor = questionPercentage >= 80 ? colors.success : questionPercentage >= 60 ? colors.warning : colors.danger
        
        drawBox(page, margin, questionHeaderY, contentWidth, questionHeaderHeight, colors.border, colors.lightGray)
        
        page.drawText(`Question ${index + 1}`, {
          x: margin + 8,
          y: yPosition + 20,
          size: 14,
          font: boldFont,
          color: colors.primary,
        })
        
        page.drawText(`Type: ${questionType.toUpperCase()}`, {
          x: margin + 150,
          y: yPosition + 20,
          size: 10,
          font: font,
          color: colors.muted,
        })
        
        page.drawText(`Score: ${score}/${maxScore} (${questionPercentage}%)`, {
          x: margin + 300,
          y: yPosition + 20,
          size: 12,
          font: boldFont,
          color: questionScoreColor,
        })
        
        yPosition -= questionHeaderHeight + 8
        
        // Question prompt
        if (question?.prompt) {
          drawText('Question:', 10, true, colors.secondary)
          drawText(question.prompt, 10, false, colors.text, margin + 10)
          yPosition -= 5
        }
        
        // Answer
        const answerText = response.answer || 'No answer provided'
        drawText('Answer:', 10, true, colors.secondary)
        drawText(answerText, 10, false, colors.text, margin + 10)
        yPosition -= 5
        
        // AI Feedback
        if (response.aiFeedback) {
          // Calculate dynamic height based on content
          let estimatedHeight = 30 // Base height for correctness
          
          if (response.aiFeedback.rationale) {
            const rationaleLines = wrapText(response.aiFeedback.rationale, font, 9, contentWidth - 40)
            estimatedHeight += 14 + (rationaleLines.length * 12) + 4
          }
          
          if (response.aiFeedback.suggestions && Array.isArray(response.aiFeedback.suggestions) && response.aiFeedback.suggestions.length > 0) {
            estimatedHeight += 14
            response.aiFeedback.suggestions.slice(0, 3).forEach((suggestion: string) => {
              const suggestionLines = wrapText(`• ${suggestion}`, font, 9, contentWidth - 40)
              estimatedHeight += suggestionLines.length * 12
            })
            estimatedHeight += 4
          }
          
          if (response.aiFeedback.flaggedIssues && Array.isArray(response.aiFeedback.flaggedIssues) && response.aiFeedback.flaggedIssues.length > 0) {
            estimatedHeight += 14
          }
          
          if ((response.aiFeedback as any).insights) {
            const insights = (response.aiFeedback as any).insights
            if (insights.strengths && insights.strengths.length > 0) estimatedHeight += 12
            if (insights.weaknesses && insights.weaknesses.length > 0) estimatedHeight += 12
          }
          
          const feedbackBoxHeight = Math.max(estimatedHeight, 80)
          const feedbackBoxY = yPosition + feedbackBoxHeight
          
          drawBox(page, margin + 10, feedbackBoxY, contentWidth - 20, feedbackBoxHeight, colors.border, rgb(0.95, 0.97, 1))
          
          let feedbackY = yPosition + feedbackBoxHeight - 15
          
          if (response.aiFeedback.correctness) {
            const correctnessColor = response.aiFeedback.correctness === 'Correct' 
              ? colors.success 
              : response.aiFeedback.correctness === 'Partially Correct' 
              ? colors.warning 
              : colors.danger
            
            page.drawText(`Correctness: ${response.aiFeedback.correctness}`, {
              x: margin + 18,
              y: feedbackY,
              size: 11,
              font: boldFont,
              color: correctnessColor,
            })
            feedbackY -= 16
          }
          
          if (response.aiFeedback.rationale) {
            page.drawText('Rationale:', {
              x: margin + 18,
              y: feedbackY,
              size: 10,
              font: boldFont,
              color: colors.secondary,
            })
            feedbackY -= 14
            
            const rationaleLines = wrapText(response.aiFeedback.rationale, font, 9, contentWidth - 40)
            rationaleLines.forEach((line) => {
              page.drawText(line, {
                x: margin + 18,
                y: feedbackY,
                size: 9,
                font: font,
                color: colors.text,
              })
              feedbackY -= 12
            })
            feedbackY -= 4
          }
          
          if (response.aiFeedback.suggestions && Array.isArray(response.aiFeedback.suggestions) && response.aiFeedback.suggestions.length > 0) {
            page.drawText('Suggestions:', {
              x: margin + 18,
              y: feedbackY,
              size: 10,
              font: boldFont,
              color: colors.secondary,
            })
            feedbackY -= 14
            
            response.aiFeedback.suggestions.slice(0, 3).forEach((suggestion: string) => {
              const suggestionLines = wrapText(`• ${suggestion}`, font, 9, contentWidth - 40)
              suggestionLines.forEach((line) => {
                page.drawText(line, {
                  x: margin + 18,
                  y: feedbackY,
                  size: 9,
                  font: font,
                  color: colors.text,
                })
                feedbackY -= 12
              })
            })
            feedbackY -= 4
          }
          
          if (response.aiFeedback.flaggedIssues && Array.isArray(response.aiFeedback.flaggedIssues) && response.aiFeedback.flaggedIssues.length > 0) {
            page.drawText(`Flagged Issues: ${response.aiFeedback.flaggedIssues.join(', ')}`, {
              x: margin + 18,
              y: feedbackY,
              size: 9,
              font: font,
              color: colors.danger,
            })
            feedbackY -= 14
          }
          
          // AI Insights if available
          if ((response.aiFeedback as any).insights) {
            const insights = (response.aiFeedback as any).insights
            if (insights.strengths && insights.strengths.length > 0) {
              page.drawText(`Strengths: ${insights.strengths.slice(0, 2).join(', ')}`, {
                x: margin + 18,
                y: feedbackY,
                size: 9,
                font: font,
                color: colors.success,
              })
              feedbackY -= 12
            }
            if (insights.weaknesses && insights.weaknesses.length > 0) {
              page.drawText(`Weaknesses: ${insights.weaknesses.slice(0, 2).join(', ')}`, {
                x: margin + 18,
                y: feedbackY,
                size: 9,
                font: font,
                color: colors.warning,
              })
              feedbackY -= 12
            }
          }
          
          yPosition = feedbackY - 10
        }
        
        // Judge0 Results (only for code questions)
        if (response.judge0Result && questionType === 'code') {
          const judge0BoxHeight = 60
          const judge0BoxY = yPosition + judge0BoxHeight
          
          drawBox(page, margin + 10, judge0BoxY, contentWidth - 20, judge0BoxHeight, colors.border, rgb(0.98, 0.98, 0.98))
          
          let judge0Y = yPosition + 45
          
          page.drawText('Code Execution Results:', {
            x: margin + 18,
            y: judge0Y,
            size: 10,
            font: boldFont,
            color: colors.secondary,
          })
          judge0Y -= 14
          
          if (response.judge0Result.status?.description) {
            page.drawText(`Status: ${response.judge0Result.status.description}`, {
              x: margin + 18,
              y: judge0Y,
              size: 9,
              font: font,
              color: colors.text,
            })
            judge0Y -= 12
          }
          
          const judge0Result = response.judge0Result as any
          if (typeof judge0Result.passedTests === 'number' && typeof judge0Result.totalTests === 'number') {
            const testPercentage = judge0Result.totalTests > 0
              ? Math.round((judge0Result.passedTests / judge0Result.totalTests) * 100)
              : 0
            page.drawText(`Tests Passed: ${judge0Result.passedTests}/${judge0Result.totalTests} (${testPercentage}%)`, {
              x: margin + 18,
              y: judge0Y,
              size: 9,
              font: font,
              color: colors.text,
            })
            judge0Y -= 12
          }
          
          if (response.judge0Result.time) {
            page.drawText(`Execution Time: ${response.judge0Result.time}s`, {
              x: margin + 18,
              y: judge0Y,
              size: 9,
              font: font,
              color: colors.text,
            })
            judge0Y -= 12
          }
          
          yPosition = judge0Y - 10
        }
        
        yPosition -= 15
      })
    } else {
      drawText('No responses available', 12)
    }
    
    // ========== FOOTER ==========
    // Add footer to all pages
    const pages = pdfDoc.getPages()
    pages.forEach((p: any) => {
      p.drawText('Generated by MachineHack Enterprise', {
        x: margin,
        y: 30,
        size: 9,
        font: font,
        color: colors.muted,
      })
      p.drawText(new Date().toLocaleDateString(), {
        x: width - margin - 100,
        y: 30,
        size: 9,
        font: font,
        color: colors.muted,
      })
    })
    
    // Serialize the PDF to bytes
    const pdfBytes = await pdfDoc.save()
    
    logInfo('Enhanced PDF generated successfully', { size: pdfBytes.length })
    
    return Buffer.from(pdfBytes)
  } catch (error) {
    logError('Error in PDF generation with pdf-lib', { error })
    throw error
  }
}

export async function generateSummaryReport(submissions: SubmissionWithDetails[]): Promise<Buffer> {
  try {
    logInfo('Creating summary PDF with pdf-lib...')
    
    const pdfDoc = await PDFDocument.create()
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    let page = pdfDoc.addPage([595, 842])
    const { width, height } = page.getSize()
    let yPosition = height - 50
    
    const drawText = (text: string, size: number, isBold = false) => {
      const selectedFont = isBold ? boldFont : font
      
      if (yPosition < 50) {
        page = pdfDoc.addPage([595, 842])
        yPosition = height - 50
      }
      
      page.drawText(text, {
        x: 50,
        y: yPosition,
        size,
        font: selectedFont,
        color: rgb(0, 0, 0),
      })
      
      yPosition -= size + 5
    }
    
    // Header
    drawText('Assessment Summary Report', 24, true)
    yPosition -= 10
    drawText(`Total Submissions: ${submissions.length}`, 14)
    yPosition -= 15
    
    // Calculate statistics
    const totalScore = submissions.reduce((sum, s) => sum + s.totalScore, 0)
    const totalMaxScore = submissions.reduce((sum, s) => sum + s.maxTotalScore, 0)
    const averagePercentage = totalMaxScore > 0 
      ? Math.round((totalScore / totalMaxScore) * 100) 
      : 0
    
    drawText('Overall Statistics', 16, true)
    yPosition -= 5
    drawText(`Average Score: ${averagePercentage}%`, 12)
    drawText(`Total Score: ${totalScore}/${totalMaxScore}`, 12)
    yPosition -= 15
    
    // Individual submissions
    drawText('Submissions', 16, true)
    yPosition -= 10
    
    submissions.forEach((submission, index) => {
      if (yPosition < 100) {
        page = pdfDoc.addPage([595, 842])
        yPosition = height - 50
      }
      
      const percentage = submission.maxTotalScore > 0
        ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
        : 0
      
      drawText(`${index + 1}. ${submission.user?.name || 'Unknown'}`, 12, true)
      drawText(`   Score: ${submission.totalScore}/${submission.maxTotalScore} (${percentage}%)`, 11)
      drawText(`   Submitted: ${submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : 'N/A'}`, 11)
      yPosition -= 5
    })
    
    // Footer
    yPosition = 50
    drawText('Generated by MachineHack Enterprise', 10)
    drawText(new Date().toLocaleDateString(), 10)
    
    const pdfBytes = await pdfDoc.save()
    logInfo('Summary PDF generated successfully', { size: pdfBytes.length })
    
    return Buffer.from(pdfBytes)
  } catch (error) {
    logError('Error in summary PDF generation', { error })
    throw error
  }
}
