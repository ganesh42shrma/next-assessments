'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search, Download, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'

interface LeetCodeProblem {
  title: string
  titleSlug: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  tags?: Array<{ name: string; slug: string }>
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImportSuccess: () => void
}

export default function LeetCodeImportDialog({ open, onOpenChange, onImportSuccess }: Props) {
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)
  const [problems, setProblems] = useState<LeetCodeProblem[]>([])
  const [selectedProblem, setSelectedProblem] = useState<LeetCodeProblem | null>(null)
  const [difficulty, setDifficulty] = useState<string | undefined>(undefined)
  const [tags, setTags] = useState<string>('')

  const handleSearch = async () => {
    setSearching(true)
    try {
      const response = await fetch('/api/admin/questions/leetcode/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          difficulty: difficulty || undefined,
          tags: tags ? tags.split(',').map(t => t.trim()) : undefined,
          limit: 20,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to search LeetCode problems')
      }

      const data = await response.json()
      setProblems(data.problems || [])
      
      if (data.problems?.length === 0) {
        toast.info('No problems found. Try different search criteria.')
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to search LeetCode problems')
      console.error('Search error:', error)
    } finally {
      setSearching(false)
    }
  }

  const handleImport = async (problem: LeetCodeProblem) => {
    setImporting(true)
    try {
      const response = await fetch('/api/admin/questions/leetcode/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleSlug: problem.titleSlug,
          languagePreference: ['javascript', 'python'],
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to import problem')
      }

      const data = await response.json()
      toast.success(`Imported "${problem.title}" successfully!`)
      onImportSuccess()
      onOpenChange(false)
      setSelectedProblem(null)
      setProblems([])
    } catch (error: any) {
      toast.error(error.message || 'Failed to import problem')
      console.error('Import error:', error)
    } finally {
      setImporting(false)
    }
  }

  const getDifficultyColor = (diff: string) => {
    if (diff === 'Easy') return 'bg-green-100 text-green-800 border-green-300'
    if (diff === 'Medium') return 'bg-yellow-100 text-yellow-800 border-yellow-300'
    if (diff === 'Hard') return 'bg-red-100 text-red-800 border-red-300'
    return 'bg-gray-100 text-gray-800 border-gray-300'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Import from LeetCode</DialogTitle>
          <DialogDescription className="text-sm">
            Search and import LeetCode coding problems directly into your question bank
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Form */}
          <div className="flex flex-col sm:grid sm:grid-cols-3 gap-3">
            <Select value={difficulty || undefined} onValueChange={(val) => setDifficulty(val || undefined)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Difficulty (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EASY">Easy</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HARD">Hard</SelectItem>
              </SelectContent>
            </Select>

            <Input
              placeholder="Tags (comma-separated)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full"
            />

            <Button onClick={handleSearch} disabled={searching} className="w-full sm:w-auto">
              {searching ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  <span className="hidden sm:inline">Searching...</span>
                  <span className="sm:hidden">Search...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </>
              )}
            </Button>
          </div>

          {/* Problems List */}
          {problems.length > 0 && (
            <div className="space-y-3 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
              <h3 className="text-sm font-medium">Found {problems.length} problems:</h3>
              {problems.map((problem) => (
                <Card key={problem.titleSlug} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base sm:text-lg break-words">{problem.title}</CardTitle>
                        <CardDescription className="mt-1 text-xs sm:text-sm break-all">
                          Slug: {problem.titleSlug}
                        </CardDescription>
                        {problem.tags && problem.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {problem.tags.slice(0, 5).map((tag) => (
                              <Badge key={tag.slug} variant="outline" className="text-xs">
                                {tag.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-row sm:flex-col gap-2 sm:items-end sm:gap-2">
                        <Badge className={getDifficultyColor(problem.difficulty)}>
                          {problem.difficulty}
                        </Badge>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(`https://leetcode.com/problems/${problem.titleSlug}`, '_blank')}
                            className="text-xs px-2 sm:px-3"
                          >
                            <ExternalLink className="w-3 h-3 sm:mr-1" />
                            <span className="hidden sm:inline">View</span>
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleImport(problem)}
                            disabled={importing}
                            className="text-xs px-2 sm:px-3"
                          >
                            {importing && selectedProblem?.titleSlug === problem.titleSlug ? (
                              <>
                                <Loader2 className="w-3 h-3 sm:mr-1 animate-spin" />
                                <span className="hidden sm:inline">Importing...</span>
                                <span className="sm:hidden">...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3 h-3 sm:mr-1" />
                                Import
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}

          {problems.length === 0 && !searching && (
            <div className="text-center py-6 sm:py-8 text-gray-500 px-2">
              <p className="text-sm sm:text-base">Enter search criteria and click &quot;Search&quot; to find LeetCode problems</p>
              <p className="text-xs sm:text-sm mt-2">Tip: Leave fields empty to see popular problems</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

