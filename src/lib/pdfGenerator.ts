import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import type { SubmissionWithDetails } from '@/types/grading'

export async function generateAssessmentReport(submission: SubmissionWithDetails): Promise<Buffer> {
  try {
    console.log('Creating PDF with pdf-lib...')
    
    // Create a new PDF document
    const pdfDoc = await PDFDocument.create()
    
    // Embed the font
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    // Add a page
    let page = pdfDoc.addPage([595, 842]) // A4 size in points
    const { width, height } = page.getSize()
    let yPosition = height - 50
    
    const drawText = (text: string, size: number, isBold = false, color = rgb(0, 0, 0)) => {
      const selectedFont = isBold ? boldFont : font
      const lines = text.split('\n')
      
      for (const line of lines) {
        // Check if we need a new page
        if (yPosition < 50) {
          page = pdfDoc.addPage([595, 842])
          yPosition = height - 50
        }
        
        // Wrap long lines
        const maxWidth = width - 100
        const words = line.split(' ')
        let currentLine = ''
        
        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word
          const textWidth = selectedFont.widthOfTextAtSize(testLine, size)
          
          if (textWidth > maxWidth && currentLine) {
            page.drawText(currentLine, {
              x: 50,
              y: yPosition,
              size,
              font: selectedFont,
              color,
            })
            yPosition -= size + 5
            currentLine = word
            
            // Check if we need a new page
            if (yPosition < 50) {
              page = pdfDoc.addPage([595, 842])
              yPosition = height - 50
            }
          } else {
            currentLine = testLine
          }
        }
        
        if (currentLine) {
          page.drawText(currentLine, {
            x: 50,
            y: yPosition,
            size,
            font: selectedFont,
            color,
          })
          yPosition -= size + 5
        }
      }
    }
    
    // Header
    drawText('Assessment Report', 24, true)
    yPosition -= 10
    
    // Candidate Information
    drawText('Candidate Information', 16, true)
    yPosition -= 5
    drawText(`Name: ${submission.user?.name || 'N/A'}`, 12)
    drawText(`Email: ${submission.user?.email || 'N/A'}`, 12)
    drawText(`Assessment: ${submission.assignment?.title || 'N/A'}`, 12)
    drawText(`Duration: ${submission.assignment?.duration || 0} minutes`, 12)
    drawText(`Submitted: ${submission.submittedAt ? new Date(submission.submittedAt).toLocaleDateString() : 'Not submitted'}`, 12)
    yPosition -= 10
    
    // Overall Score
    const percentage = submission.maxTotalScore > 0
      ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
      : 0
    drawText('Overall Score', 16, true)
    yPosition -= 5
    drawText(`Score: ${submission.totalScore}/${submission.maxTotalScore} (${percentage}%)`, 14, true)
    yPosition -= 15
    
    // Question-by-Question Breakdown
    if (submission.responses && submission.responses.length > 0) {
      drawText('Question Breakdown', 16, true)
      yPosition -= 10
      
      submission.responses.forEach((response, index) => {
        // Check if we need a new page
        if (yPosition < 150) {
          page = pdfDoc.addPage([595, 842])
          yPosition = height - 50
        }
        
        drawText(`Question ${index + 1}`, 14, true)
        yPosition -= 5
        drawText(`Score: ${response.score || 0}`, 12)
        
        if (response.aiFeedback) {
          drawText(`Correctness: ${response.aiFeedback.correctness || 'N/A'}`, 12)
          
          if (response.aiFeedback.rationale) {
            const rationale = `Rationale: ${response.aiFeedback.rationale}`
            drawText(rationale, 12)
          }
          
          if (response.aiFeedback.suggestions && Array.isArray(response.aiFeedback.suggestions) && response.aiFeedback.suggestions.length > 0) {
            drawText('Suggestions:', 12)
            response.aiFeedback.suggestions.forEach((suggestion: string) => {
              drawText(`• ${suggestion}`, 11)
            })
          }
          
          if (response.aiFeedback.flaggedIssues && Array.isArray(response.aiFeedback.flaggedIssues) && response.aiFeedback.flaggedIssues.length > 0) {
            drawText(`Flagged Issues: ${response.aiFeedback.flaggedIssues.join(', ')}`, 12, false, rgb(0.8, 0, 0))
          }
        }
        
        if (response.judge0Result) {
          drawText('Code Execution Results:', 12)
          drawText(`Status: ${response.judge0Result.status?.description || 'Unknown'}`, 11)
          
          if (response.judge0Result.stdout) {
            drawText(`Output: ${response.judge0Result.stdout}`, 11)
          }
          
          if (response.judge0Result.stderr) {
            drawText(`Errors: ${response.judge0Result.stderr}`, 11, false, rgb(0.8, 0, 0))
          }
          
          if (response.judge0Result.time) {
            drawText(`Execution Time: ${response.judge0Result.time}s`, 11)
          }
        }
        
        // Truncate long answers for PDF
        const answerText = response.answer || 'No answer provided'
        const truncatedAnswer = answerText.length > 200 
          ? answerText.substring(0, 200) + '...' 
          : answerText
        drawText(`Answer: ${truncatedAnswer}`, 11)
        
        yPosition -= 15
      })
    } else {
      drawText('Question Breakdown', 16, true)
      yPosition -= 5
      drawText('No responses available', 12)
    }
    
    // Footer on last page
    yPosition = 50
    drawText('Generated by MachineHack Enterprise', 10, false, rgb(0.5, 0.5, 0.5))
    drawText(new Date().toLocaleDateString(), 10, false, rgb(0.5, 0.5, 0.5))
    
    // Serialize the PDF to bytes
    const pdfBytes = await pdfDoc.save()
    
    console.log('PDF generated successfully, size:', pdfBytes.length)
    
    return Buffer.from(pdfBytes)
  } catch (error) {
    console.error('Error in PDF generation with pdf-lib:', error)
    throw error
  }
}

export async function generateSummaryReport(submissions: SubmissionWithDetails[]): Promise<Buffer> {
  try {
    console.log('Creating summary PDF with pdf-lib...')
    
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
    console.log('Summary PDF generated successfully, size:', pdfBytes.length)
    
    return Buffer.from(pdfBytes)
  } catch (error) {
    console.error('Error in summary PDF generation:', error)
    throw error
  }
}
