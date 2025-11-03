import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Code, ListChecks, MessageSquare, Mic, FileText } from 'lucide-react'

const typeIcons: Record<string, any> = {
  mcq: ListChecks,
  code: Code,
  short: MessageSquare,
  scenario: FileText,
  audio: Mic,
}

export function QuestionPreviewCard({ question }: { question: any }) {
  const Icon = typeIcons[question.type] || FileText
  const badgeVariant =
    question.status === 'complete' ? undefined : question.status === 'failed' ? 'destructive' : 'secondary'

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-[var(--black)]" />
          <span className="text-sm text-muted-foreground">{question.type.toUpperCase()}</span>
        </div>
        <Badge variant={badgeVariant as any}>{question.status}</Badge>
      </div>
      <h3 className="font-semibold mb-1">{question.title || 'Untitled'}</h3>
      <p className="text-sm text-muted-foreground line-clamp-3">{question.prompt}</p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="ghost">Edit</Button>
        <Button size="sm" variant="ghost">Regenerate</Button>
        <Button size="sm" variant="destructive">Delete</Button>
      </div>
    </Card>
  )
}


