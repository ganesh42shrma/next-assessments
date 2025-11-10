'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HTMLContent } from '@/components/ui/html-content'
import { Eye, Code, CheckCircle, XCircle } from 'lucide-react'

interface CodeQuestionViewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  question: any
}

export default function CodeQuestionViewDialog({ open, onOpenChange, question }: CodeQuestionViewDialogProps) {
  if (!question || question.type !== 'code') return null

  // Get language configs (support both new format and legacy)
  const languageConfigs = question.codeConfigs || 
    (question.language ? [{ 
      language: question.language, 
      preCode: question.preCode || '', 
      testCases: question.testCases || [],
      exampleInput: question.exampleInput || '',
      exampleOutput: question.exampleOutput || ''
    }] : [])

  const getLanguageColor = (lang: string) => {
    const colors: Record<string, string> = {
      javascript: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      python: 'bg-blue-100 text-blue-800 border-blue-300',
      java: 'bg-orange-100 text-orange-800 border-orange-300',
      cpp: 'bg-purple-100 text-purple-800 border-purple-300',
      c: 'bg-gray-100 text-gray-800 border-gray-300',
      csharp: 'bg-green-100 text-green-800 border-green-300',
      php: 'bg-indigo-100 text-indigo-800 border-indigo-300',
      ruby: 'bg-red-100 text-red-800 border-red-300',
      go: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      rust: 'bg-orange-100 text-orange-800 border-orange-300',
      swift: 'bg-pink-100 text-pink-800 border-pink-300',
    }
    return colors[lang.toLowerCase()] || 'bg-gray-100 text-gray-800 border-gray-300'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] xs:w-[96vw] sm:max-w-3xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl sm:text-2xl">
            <Eye className="w-5 h-5 sm:w-6 sm:h-6" />
            Code Question Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Question Prompt */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Problem Description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm sm:text-base leading-relaxed">
                <HTMLContent content={question.prompt || ''} />
              </div>
            </CardContent>
          </Card>

          {/* Question Metadata */}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Badge variant="outline" className="text-xs sm:text-sm">
              CODE
            </Badge>
            <span className="text-gray-600">Max Score: <strong>{question.maxScore}</strong></span>
            {question.rubricVersion && (
              <span className="text-gray-600">Version: <strong>{question.rubricVersion}</strong></span>
            )}
            {question.isAIGenerated && (
              <Badge variant="secondary" className="text-xs sm:text-sm">
                AI Generated
              </Badge>
            )}
            {question.isLeetCodeImported && (
              <Badge variant="secondary" className="text-xs sm:text-sm">
                LeetCode Import
              </Badge>
            )}
            {question.leetCodeTitleSlug && (
              <a
                href={`https://leetcode.com/problems/${question.leetCodeTitleSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline text-xs sm:text-sm"
              >
                View on LeetCode →
              </a>
            )}
          </div>

          {/* Language Configurations */}
          {languageConfigs.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Code className="w-5 h-5" />
                Language Configurations
              </h3>
              {languageConfigs.map((config: any, idx: number) => (
                <Card key={idx} className="border-l-4 border-l-blue-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <Badge className={getLanguageColor(config.language)}>
                          {config.language.toUpperCase()}
                        </Badge>
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Starter Code */}
                    {config.preCode && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-gray-700">Starter Code:</h4>
                        <pre className="bg-blue-50 border border-blue-200 p-3 rounded text-xs sm:text-sm overflow-x-auto">
                          <code className="text-gray-700">{config.preCode}</code>
                        </pre>
                      </div>
                    )}

                    {/* Example Input/Output */}
                    {(config.exampleInput || config.exampleOutput) && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-gray-700">Example:</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {config.exampleInput && (
                            <div>
                              <div className="text-xs text-gray-600 mb-1">Input:</div>
                              <pre className="bg-blue-50 border border-blue-200 p-2 rounded text-xs whitespace-pre-wrap text-gray-700">
                                {config.exampleInput}
                              </pre>
                            </div>
                          )}
                          {config.exampleOutput && (
                            <div>
                              <div className="text-xs text-gray-600 mb-1">Output:</div>
                              <pre className="bg-blue-50 border border-blue-200 p-2 rounded text-xs whitespace-pre-wrap text-gray-700">
                                {config.exampleOutput}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Test Cases */}
                    {config.testCases && config.testCases.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-gray-700">
                          Test Cases ({config.testCases.length}):
                        </h4>
                        <div className="space-y-2">
                          {config.testCases.map((testCase: any, tcIdx: number) => (
                            <Card key={tcIdx} className={testCase.isHidden ? 'bg-gray-100 border-gray-300 opacity-75' : 'bg-white border-gray-200'}>
                              <CardContent className="p-3">
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium text-gray-600">
                                      Test Case {tcIdx + 1}
                                    </span>
                                    {testCase.isHidden && (
                                      <Badge variant="secondary" className="text-xs">
                                        Hidden
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                  {testCase.input && (
                                    <div>
                                      <div className="text-gray-600 mb-1">Input:</div>
                                      <pre className="bg-blue-50 border border-blue-200 p-2 rounded whitespace-pre-wrap text-gray-700">
                                        {testCase.input}
                                      </pre>
                                    </div>
                                  )}
                                  {testCase.expectedOutput && (
                                    <div>
                                      <div className="text-gray-600 mb-1">Expected Output:</div>
                                      <pre className="bg-blue-50 border border-blue-200 p-2 rounded whitespace-pre-wrap text-gray-700">
                                        {testCase.expectedOutput}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Rubric Information */}
          {question.rubric && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Rubric</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {question.rubric.keywords && question.rubric.keywords.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Keywords:</h4>
                    <div className="flex flex-wrap gap-2">
                      {question.rubric.keywords.map((keyword: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {question.rubric.mustInclude && question.rubric.mustInclude.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Must Include:</h4>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {question.rubric.mustInclude.map((item: string, idx: number) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

