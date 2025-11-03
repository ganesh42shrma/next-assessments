'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Mic, MicOff, Play, Pause, Square, Upload } from 'lucide-react'
import { uploadAudio } from '@/lib/s3Client'
import { formatPrompt } from '@/utils/promptFormatter'

interface AudioQuestionProps {
  question: {
    _id: string
    prompt: string
    maxScore: number
  }
  value: string
  onChange: (answer: string) => void
}

export default function AudioQuestion({ question, value, onChange }: AudioQuestionProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(value || null)
  const [isUploading, setIsUploading] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl)
      }
    }
  }, [audioUrl])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        const url = URL.createObjectURL(blob)
        setAudioUrl(url)
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    } catch (error) {
      console.error('Error starting recording:', error)
      alert('Could not access microphone. Please check permissions.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  const playAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
        setIsPlaying(false)
      } else {
        audioRef.current.play()
        setIsPlaying(true)
      }
    }
  }

  const handleAudioEnded = () => {
    setIsPlaying(false)
  }

  const uploadRecording = async () => {
    if (!audioBlob) return

    setIsUploading(true)
    try {
      const arrayBuffer = await audioBlob.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      
      const s3Url = await uploadAudio(buffer, 'user-id', question._id)
      onChange(s3Url)
      
      // Clean up local URL
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl)
      }
      setAudioUrl(s3Url)
    } catch (error) {
      console.error('Error uploading audio:', error)
      alert('Failed to upload audio. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-medium whitespace-pre-wrap">{formatPrompt(question.prompt)}</div>
      
      <div className="flex items-center gap-2 mb-4">
        <Badge variant="outline">AUDIO RESPONSE</Badge>
        <span className="text-sm text-gray-500">Max Score: {question.maxScore} points</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Record Your Response</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            {!isRecording ? (
              <Button onClick={startRecording} disabled={isUploading}>
                <Mic className="w-4 h-4 mr-2" />
                Start Recording
              </Button>
            ) : (
              <Button onClick={stopRecording} variant="destructive">
                <Square className="w-4 h-4 mr-2" />
                Stop Recording
              </Button>
            )}

            {isRecording && (
              <div className="flex items-center gap-2 text-red-600">
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                <span className="font-mono">{formatTime(recordingTime)}</span>
              </div>
            )}
          </div>

          {audioUrl && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Button onClick={playAudio} variant="outline" size="sm">
                  {isPlaying ? (
                    <Pause className="w-4 h-4 mr-2" />
                  ) : (
                    <Play className="w-4 h-4 mr-2" />
                  )}
                  {isPlaying ? 'Pause' : 'Play'}
                </Button>
                
                {audioBlob && !value && (
                  <Button onClick={uploadRecording} disabled={isUploading} size="sm">
                    <Upload className="w-4 h-4 mr-2" />
                    {isUploading ? 'Uploading...' : 'Save Recording'}
                  </Button>
                )}
              </div>

              <audio
                ref={audioRef}
                src={audioUrl}
                onEnded={handleAudioEnded}
                className="w-full"
                controls
              />
            </div>
          )}

          <div className="text-xs text-gray-500">
            <p>• Click &quot;Start Recording&quot; to begin your response</p>
            <p>• Click &quot;Stop Recording&quot; when finished</p>
            <p>• Use &quot;Save Recording&quot; to submit your audio response</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
