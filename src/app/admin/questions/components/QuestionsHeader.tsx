'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus, Sparkles, Code } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import LeetCodeImportDialog from './LeetCodeImportDialog'

interface Props {
  fetching: boolean
  onRefresh?: () => void
}

export default function QuestionsHeader({ fetching, onRefresh }: Props) {
  const [leetcodeDialogOpen, setLeetcodeDialogOpen] = useState(false)

  return (
    <>
    <div className="flex justify-between items-center mb-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Questions Management</h1>
        <p className="text-muted-foreground">Create and manage assessment questions</p>
      </div>
      <div className="flex gap-2">
          <Button 
            variant="outline" 
            disabled={fetching} 
            aria-disabled={fetching}
            onClick={() => setLeetcodeDialogOpen(true)}
          >
            <Code className="w-4 h-4 mr-2" />
            Import from LeetCode
            <Badge variant="outline" className="ml-2 text-[10px] leading-none px-1.5 py-0 rounded-full bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 border-green-300 dark:border-green-700">
              MCP
            </Badge>
          </Button>
        <Button asChild variant="outline" disabled={fetching} aria-disabled={fetching}>
          <Link href="/admin/questions/ai-generation/new">
            <Sparkles className="w-4 h-4 mr-2" />
            AI Generate
          </Link>
        </Button>
        <Button asChild disabled={fetching} aria-disabled={fetching}>
          <Link href="/admin/questions/new">
            <Plus className="w-4 h-4 mr-2" />
            Create Question
          </Link>
        </Button>
      </div>
    </div>
      <LeetCodeImportDialog
        open={leetcodeDialogOpen}
        onOpenChange={setLeetcodeDialogOpen}
        onImportSuccess={() => {
          if (onRefresh) onRefresh()
        }}
      />
    </>
  )
}


