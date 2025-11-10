'use client'

import { useState, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Play, CheckCircle, XCircle, Clock } from 'lucide-react'
import { HTMLContent } from '@/components/ui/html-content'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false })

interface CodeLanguageConfig {
  language: string
  preCode?: string
  exampleInput?: string
  exampleOutput?: string
  testCases?: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }>
}

interface CodeQuestionProps {
  question: {
    _id: string
    prompt: string
    language?: string
    codeConfigs?: CodeLanguageConfig[]
    maxScore: number
  }
  value: string
  onChange: (answer: string) => void
}

export default function CodeQuestion({ question, value, onChange }: CodeQuestionProps) {
  // Build language configs (fallback to legacy single language)
  const languageConfigs: CodeLanguageConfig[] = useMemo(() => {
    if (question.codeConfigs && question.codeConfigs.length > 0) return question.codeConfigs
    if (question.language) return [{ language: question.language, preCode: '', testCases: [] }]
    return []
  }, [question])

  const [selectedLang, setSelectedLang] = useState(languageConfigs[0]?.language || '')
  const [codeByLang, setCodeByLang] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const cfg of languageConfigs) initial[cfg.language] = cfg.preCode || ''
    try {
      const parsed = JSON.parse(value)
      if (parsed && parsed.language && typeof parsed.code === 'string') {
        initial[parsed.language] = parsed.code
      }
    } catch {}
    return initial
  })
  const code = codeByLang[selectedLang] || ''
  const [isRunning, setIsRunning] = useState(false)
  const [testResults, setTestResults] = useState<Array<{ pass: boolean; name: string; stdout?: string; stderr?: string; time?: string }>>([])

  // Reset editor state when the question changes
  useEffect(() => {
    const nextSelected = languageConfigs[0]?.language || ''
    const nextCodes: Record<string, string> = {}
    for (const cfg of languageConfigs) nextCodes[cfg.language] = cfg.preCode || ''
    try {
      const parsed = JSON.parse(value)
      if (parsed && parsed.language && typeof parsed.code === 'string') {
        nextCodes[parsed.language] = parsed.code
      }
    } catch {}
    setSelectedLang(nextSelected)
    setCodeByLang(nextCodes)
    setTestResults([])
    setIsRunning(false)
  }, [question._id, languageConfigs])

  useEffect(() => {
    // ensure parent stores combined value
    const valueToStore = JSON.stringify({ language: selectedLang, code })
    if (value !== valueToStore) {
      onChange(valueToStore)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLang, code])

  const handleCodeChange = (newCode: string | undefined) => {
    const actual = newCode ?? ''
    setCodeByLang(prev => ({ ...prev, [selectedLang]: actual }))
  }

  const runCode = async () => {
    if (!code.trim()) return

    setIsRunning(true)
    setTestResults([])

    const cfg = languageConfigs.find(c => c.language === selectedLang)
    const allCases = cfg?.testCases || []
    // Only run and show visible test cases in the candidate UI
    const cases = allCases.filter(tc => !tc.isHidden)
    const results: Array<{ pass: boolean; name: string; stdout?: string; stderr?: string; time?: string }> = []
    try {
      for (let idx = 0; idx < cases.length; idx++) {
        const tc = cases[idx]
        const response = await fetch('/api/judge0/run', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sourceCode: code,
            language: selectedLang,
            stdin: tc.input || '', // Send stdin for all languages - the wrapper will handle it
            expectedOutput: tc.expectedOutput || undefined,
          }),
        })
        const result = await response.json()
        const stdout = (result.stdout || '').trim()
        const expected = (tc.expectedOutput || '').trim()
        const pass = expected ? stdout === expected : !!stdout && !result.stderr
        const baseLabel = 'Test case'
        const expectedPreview = expected ? expected.replace(/\s+/g, ' ').slice(0, 40) : ''
        const name = expectedPreview ? `${baseLabel} ${idx + 1}: expects ${expectedPreview}${expected.length > 40 ? '…' : ''}` : `${baseLabel} #${idx + 1}`
        results.push({ pass, name, stdout, stderr: result.stderr, time: result.time })
      }
    } catch (error) {
      results.push({ pass: false, name: 'Execution', stderr: 'Failed to run code. Please try again.' })
    } finally {
      setTestResults(results)
      setIsRunning(false)
    }
  }

  const getLanguageColor = (lang: string) => {
    const colors = {
      python: 'bg-muted text-foreground',
      javascript: 'bg-muted text-foreground',
      java: 'bg-muted text-foreground',
      cpp: 'bg-muted text-foreground',
      csharp: 'bg-muted text-foreground',
    }
    return colors[lang.toLowerCase() as keyof typeof colors] || 'bg-muted text-foreground'
  }

  return (
    <div className="h-full flex flex-col">
      {/* Two-pane layout with fixed height, page scroll removed for code questions */}
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-4 flex-1 min-h-0 overflow-hidden">
        {/* Left pane scrolls */}
        <div className="space-y-4 pr-2 overflow-auto">
          <div className="text-lg font-medium">
            <HTMLContent content={question.prompt || ''} />
          </div>
          <div>
            {languageConfigs.map((cfg) => (
              cfg.exampleInput || cfg.exampleOutput ? (
                <div key={cfg.language} className="mb-3">
                  <div className="text-sm font-medium">Example ({cfg.language.toUpperCase()})</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Input</div>
                      <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{cfg.exampleInput || '-'}</pre>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Output</div>
                      <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{cfg.exampleOutput || '-'}</pre>
                    </div>
                  </div>
                </div>
              ) : null
            ))}
          </div>
          <div className="text-sm text-gray-500">Max Score: {question.maxScore} points</div>
        </div>

        {/* Right pane: editor fills the available height */}
        <div className="space-y-2 flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <Badge className={getLanguageColor(selectedLang)}>{selectedLang.toUpperCase()}</Badge>
            </div>
            <select
              className="border rounded px-2 py-1 text-sm"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
            >
              {languageConfigs.map((cfg) => (
                <option key={cfg.language} value={cfg.language}>{cfg.language.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="border rounded overflow-hidden flex-1 min-h-0">
            <MonacoEditor
              height="100%"
              language={selectedLang === 'cpp' ? 'cpp' : selectedLang}
              value={code}
              onChange={handleCodeChange}
              beforeMount={(monaco) => {
                try {
                  monaco.editor.defineTheme('ocean-blue', {
                    base: 'vs-dark',
                    inherit: true,
                    rules: [],
                    colors: {
                      'editor.background': '#1f2a37', // blue-gray background
                      'editor.foreground': '#e5e7eb',
                      'editorLineNumber.foreground': '#94a3b8',
                      'editorLineNumber.activeForeground': '#cbd5e1',
                      'editor.selectionBackground': '#33415599',
                      'editor.inactiveSelectionBackground': '#33415555',
                      'editor.cursorForeground': '#f8fafc',
                      'editor.lineHighlightBackground': '#0f172a55',
                      'editorIndentGuide.background': '#47556966',
                      'editorIndentGuide.activeBackground': '#94a3b8aa',
                    },
                  })
                } catch {}
              }}
              theme="ocean-blue"
              options={{ minimap: { enabled: false }, fontSize: 14, smoothScrolling: true, contextmenu: false }}
            />
          </div>
          <div className="flex gap-2 mt-2 flex-shrink-0">
            <Button onClick={runCode} disabled={isRunning || !code.trim()}>
              {isRunning ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Tests
                </>
              )}
            </Button>
          </div>
          {testResults.length > 0 && (
            <Card className="mt-2 flex-shrink-0 max-h-48 overflow-auto">
              <CardHeader className="flex-shrink-0">
                <CardTitle className="text-sm">Test Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {testResults.map((tr, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    {tr.pass ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                    <span>Test {i + 1}</span>
                    <span className="text-gray-700">— {tr.name}</span>
                    {tr.time && <span className="text-gray-500">({tr.time}s)</span>}
                    {tr.stderr && <span className="text-red-700">{tr.stderr}</span>}
                  </div>
                ))}
                {(() => {
                  const total = (languageConfigs.find(c => c.language === selectedLang)?.testCases || []).length
                  const hidden = Math.max(0, total - testResults.length)
                  return hidden > 0 ? (
                    <div className="text-xs text-gray-500">{hidden} additional hidden test(s) will be evaluated after submission.</div>
                  ) : null
                })()}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
