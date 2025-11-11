'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Play, Clock, CheckCircle, XCircle, ArrowLeft, Sparkles } from 'lucide-react'
import Link from 'next/link'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false })

interface CodeLanguageConfig {
  language: string
  preCode?: string
  exampleInput?: string
  exampleOutput?: string
  testCases?: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }>
}

export default function AdminCodeTesterPage() {
  const params = useParams() as { id: string }
  const questionId = params?.id

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [question, setQuestion] = useState<any>(null)

  const languageConfigs: CodeLanguageConfig[] = useMemo(() => {
    if (question?.codeConfigs && question.codeConfigs.length > 0) return question.codeConfigs
    if (question?.language) return [{ language: question.language, preCode: '', testCases: [] }]
    return []
  }, [question])

  const [selectedLang, setSelectedLang] = useState('')
  const [codeByLang, setCodeByLang] = useState<Record<string, string>>({})
  const code = codeByLang[selectedLang] || ''
  const [isRunning, setIsRunning] = useState(false)
  const [testResults, setTestResults] = useState<Array<{ pass: boolean; name: string; stdout?: string; stderr?: string; time?: string }>>([])
  const [entryFn, setEntryFn] = useState<string>('')
  const [isGeneratingSolution, setIsGeneratingSolution] = useState(false)
  const detectedFns = useMemo(() => {
    // naive extraction for selector: class Solution methods and top-level functions
    const names = new Set<string>()
    try {
      const code = codeByLang[selectedLang] || ''
      const classBody = (code.match(/class\s+Solution\s*\{([\s\S]*?)\}/) || [])[1] || ''
      const methodRegex = /(\w+)\s*\(/g
      let m
      while ((m = methodRegex.exec(classBody)) !== null) {
        const n = m[1]
        if (n && n !== 'constructor') names.add(n)
      }
      const funcRegex = /function\s+([a-zA-Z0-9_]+)\s*\(/g
      let f
      while ((f = funcRegex.exec(code)) !== null) {
        const n = f[1]
        if (n) names.add(n)
      }
    } catch {}
    return Array.from(names)
  }, [selectedLang, codeByLang])

  useEffect(() => {
    let ignore = false
    const run = async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/questions/${questionId}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data?.error || 'Failed to load question')
        if (ignore) return
        setQuestion(data.question)
        const cfgs = data.question?.codeConfigs || (data.question?.language ? [{ language: data.question.language, preCode: '' }] : [])
        const nextSelected = cfgs[0]?.language || ''
        const nextCodes: Record<string, string> = {}
        for (const cfg of cfgs) nextCodes[cfg.language] = cfg.preCode || ''
        setSelectedLang(nextSelected)
        setCodeByLang(nextCodes)
        setError(null)
      } catch (e: any) {
        setError(e?.message || 'Failed to load')
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    if (questionId) run()
    return () => { ignore = true }
  }, [questionId])

  const handleCodeChange = (newCode: string | undefined) => {
    const actual = newCode ?? ''
    setCodeByLang(prev => ({ ...prev, [selectedLang]: actual }))
  }

  const runAllTests = async () => {
    if (!code.trim()) return
    setIsRunning(true)
    setTestResults([])
    try {
      const cfg = languageConfigs.find(c => c.language === selectedLang)
      const cases = cfg?.testCases || []
      const results: Array<{ pass: boolean; name: string; stdout?: string; stderr?: string; time?: string }>= []
      for (let idx = 0; idx < cases.length; idx++) {
        const tc = cases[idx]
        const response = await fetch('/api/judge0/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceCode: code,
            language: selectedLang,
            stdin: tc.input || '',
            expectedOutput: tc.expectedOutput || undefined,
            functionName: entryFn || undefined,
          }),
        })
        const result = await response.json()
        const stdout = (result.stdout || '').trim()
        const expected = (tc.expectedOutput || '').trim()
        const pass = expected ? stdout === expected : !!stdout && !result.stderr
        const label = tc.isHidden ? 'Hidden' : 'Public'
        const expectedPreview = expected ? expected.replace(/\s+/g, ' ').slice(0, 60) : ''
        const name = expectedPreview ? `${label} ${idx + 1}: expects ${expectedPreview}${expected.length > 60 ? '…' : ''}` : `${label} #${idx + 1}`
        results.push({ pass, name, stdout, stderr: result.stderr, time: result.time })
      }
      setTestResults(results)
    } catch (e) {
      setTestResults([{ pass: false, name: 'Execution', stderr: 'Failed to run code. Please try again.' }])
    } finally {
      setIsRunning(false)
    }
  }

  const generateAISolution = async () => {
    if (!selectedLang || !questionId) return
    setIsGeneratingSolution(true)
    try {
      const response = await fetch(`/api/admin/questions/${questionId}/generate-solution`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: selectedLang }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate solution')
      }
      if (data.solution) {
        // Update the code in the editor
        setCodeByLang(prev => ({ ...prev, [selectedLang]: data.solution }))
      }
    } catch (error: any) {
      alert(`Failed to generate solution: ${error.message || 'Unknown error'}`)
    } finally {
      setIsGeneratingSolution(false)
    }
  }

  const getLanguageColor = (lang: string) => {
    const colors = { python: 'bg-muted text-foreground', javascript: 'bg-muted text-foreground', java: 'bg-muted text-foreground', cpp: 'bg-muted text-foreground', csharp: 'bg-muted text-foreground' }
    return colors[lang?.toLowerCase() as keyof typeof colors] || 'bg-muted text-foreground'
  }

  if (loading) return <div className="container mx-auto p-6">Loading…</div>
  if (error) return <div className="container mx-auto p-6 text-red-600">{error}</div>
  if (!question) return null

  return (
    <div className="h-screen overflow-hidden flex flex-col">
      {/* Header area */}
      <div className="flex-shrink-0 px-4 md:px-6 pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Admin Code Tester</h1>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/questions">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to questions
            </Link>
          </Button>
        </div>
      </div>

      {/* Main two-pane area */}
      <div className="flex-1 overflow-hidden px-4 md:px-6 pb-4">
        <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-4 h-full min-h-0 overflow-hidden">
          {/* Left pane scrolls */}
          <div className="space-y-4 pr-2 overflow-auto">
            <div className="text-lg font-medium whitespace-pre-wrap">{question.prompt}</div>
            {/* Show single Example section using first language config with example data */}
            {(() => {
              const exampleConfig = languageConfigs.find(cfg => cfg.exampleInput || cfg.exampleOutput)
              if (!exampleConfig) return null
              return (
                <div className="mb-3">
                  <div className="text-sm font-medium">Example</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Input</div>
                      <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{exampleConfig.exampleInput || '-'}</pre>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Expected Output</div>
                      <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{exampleConfig.exampleOutput || '-'}</pre>
                    </div>
                  </div>
                </div>
              )
            })()}
            {/* Test Cases - shown only for admin tester */}
            <div>
              <div className="text-sm font-medium mb-2">All Test Cases ({selectedLang.toUpperCase()})</div>
              <div className="space-y-2">
                {(languageConfigs.find(c => c.language === selectedLang)?.testCases || []).map((tc, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <CardTitle className="text-sm">{tc.isHidden ? 'Hidden' : 'Public'} Test #{i + 1}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Input</div>
                          <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{tc.input || '-'}</pre>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Expected Output</div>
                          <pre className="bg-gray-50 p-2 rounded text-xs whitespace-pre-wrap">{tc.expectedOutput || '-'}</pre>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          {/* Right pane - editor with fixed height */}
          <div className="space-y-2 flex flex-col">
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
            <div className="flex items-center gap-2 flex-shrink-0">
              <label className="text-sm text-gray-600">Entry function:</label>
              <select className="border rounded px-2 py-1 text-sm" value={entryFn} onChange={e => setEntryFn(e.target.value)}>
                <option value="">Auto</option>
                {detectedFns.map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div className="border rounded overflow-hidden" style={{ height: '400px', maxHeight: '400px' }}>
              <MonacoEditor
                height="400px"
                language={selectedLang === 'cpp' ? 'cpp' : selectedLang}
                value={code}
                onChange={handleCodeChange}
                theme="vs-dark"
                options={{ minimap: { enabled: false }, fontSize: 14, smoothScrolling: true, contextmenu: false }}
              />
            </div>
            <div className="flex gap-2 mt-2 flex-shrink-0">
              <Button 
                onClick={generateAISolution} 
                disabled={isGeneratingSolution || !selectedLang}
                variant="outline"
              >
                {isGeneratingSolution ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Get AI Solution
                  </>
                )}
              </Button>
              <Button onClick={runAllTests} disabled={isRunning || !code.trim()}>
                {isRunning ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Run All Tests
                  </>
                )}
              </Button>
            </div>
            {testResults.length > 0 && (
              <Card className="mt-2 flex-shrink-0 max-h-48 overflow-auto">
                <CardHeader>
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
                      <span>{tr.name}</span>
                      {tr.time && <span className="text-gray-500">({tr.time}s)</span>}
                      {tr.stderr && <span className="text-red-700">{tr.stderr}</span>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


