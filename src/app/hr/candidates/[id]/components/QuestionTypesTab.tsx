'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileText, MessageSquare, Code, CheckCircle } from 'lucide-react'

function getQuestionTypeIcon(type: string) {
  switch (type) {
    case 'mcq': return <CheckCircle className="w-4 h-4" />
    case 'short': return <MessageSquare className="w-4 h-4" />
    case 'scenario': return <FileText className="w-4 h-4" />
    case 'code': return <Code className="w-4 h-4" />
    case 'audio': return <MessageSquare className="w-4 h-4" />
    default: return <FileText className="w-4 h-4" />
  }
}

export default function QuestionTypesTab({ breakdown }: { breakdown: Record<string, number> }) {
  const empty = Object.keys(breakdown || {}).length === 0
  return (
    <Card className="hr-card">
      <CardHeader className="hr-card-header">
        <CardTitle className="hr-text-primary">Question Type Breakdown</CardTitle>
        <CardDescription className="hr-text-secondary">Distribution of question types attempted by this candidate</CardDescription>
      </CardHeader>
      <CardContent>
        {empty ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No question data available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(breakdown).map(([type, count]) => (
              <Card key={type} className="hr-metric-card">
                <CardContent className="p-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center text-[var(--black)]">{getQuestionTypeIcon(type)}</span>
                      <p className="font-semibold capitalize">{type.replace('_', ' ')} Questions</p>
                    </div>
                    <p className="text-2xl font-bold">{count}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


