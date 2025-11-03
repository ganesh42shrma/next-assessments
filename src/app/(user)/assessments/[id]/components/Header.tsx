'use client'

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Clock, Save, CheckCircle, AlertCircle } from 'lucide-react'

interface Props {
  title: string
  index: number
  total: number
  timeText: string
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error'
  progress: number
}

export default function Header({ title, index, total, timeText, autoSaveStatus, progress }: Props) {
  return (
    <div className="mb-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-gray-600">Question {index + 1} of {total}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span className="font-mono text-lg">{timeText}</span>
          </div>
          <Badge variant={autoSaveStatus === 'saved' ? 'default' : autoSaveStatus === 'saving' ? 'secondary' : autoSaveStatus === 'error' ? 'destructive' : 'outline'}>
            {autoSaveStatus === 'saved' && <CheckCircle className="w-3 h-3 mr-1" />}
            {autoSaveStatus === 'saving' && <Save className="w-3 h-3 mr-1" />}
            {autoSaveStatus === 'error' && <AlertCircle className="w-3 h-3 mr-1" />}
            {autoSaveStatus}
          </Badge>
        </div>
      </div>
      <Progress value={progress} className="w-full" />
    </div>
  )
}


