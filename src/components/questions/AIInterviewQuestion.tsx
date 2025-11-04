'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Mic, MicOff, Square, Clock, CheckCircle } from 'lucide-react'
import { formatPrompt } from '@/utils/promptFormatter'
import { toast } from 'sonner'

interface AIInterviewQuestionProps {
  question: {
    _id: string
    prompt: string
    maxScore: number
    aiInterviewConfig?: {
      interviewType: 'technical' | 'behavioral' | 'mixed' | 'custom'
      durationMinutes: number
      customPrompt?: string
    }
  }
  value: string
  onChange: (answer: string) => void
}

interface TranscriptEntry {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function AIInterviewQuestion({ question, value, onChange }: AIInterviewQuestionProps) {
  const [isConnected, setIsConnected] = useState(false)
  const [isInterviewActive, setIsInterviewActive] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioWorkletNodeRef = useRef<AudioWorkletNode | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const durationMinutes = question.aiInterviewConfig?.durationMinutes || 5

  useEffect(() => {
    return () => {
      cleanup()
    }
  }, [])

  useEffect(() => {
    // Auto-save transcript as answer (only if not already completed)
    if (transcript.length > 0 && !value) {
      const transcriptText = transcript
        .map(entry => `${entry.role === 'user' ? 'You' : 'Interviewer'}: ${entry.content}`)
        .join('\n\n')
      onChange(JSON.stringify({ transcript: transcriptText, sessionId }))
    }
  }, [transcript, sessionId, onChange, value])

  const cleanup = () => {
    // Stop timer first
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    // Close WebSocket
    if (wsRef.current) {
      try {
        wsRef.current.close()
      } catch (error) {
        console.error('Error closing WebSocket:', error)
      }
      wsRef.current = null
    }
    // Disconnect audio processor
    if (audioWorkletNodeRef.current) {
      try {
        audioWorkletNodeRef.current.disconnect()
      } catch (error) {
        console.error('Error disconnecting audio processor:', error)
      }
      audioWorkletNodeRef.current = null
    }
    // Close audio context
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close()
      } catch (error) {
        console.error('Error closing audio context:', error)
      }
      audioContextRef.current = null
    }
    // Stop media stream tracks
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach(track => track.stop())
      } catch (error) {
        console.error('Error stopping media tracks:', error)
      }
      mediaStreamRef.current = null
    }
    setIsConnected(false)
    setIsInterviewActive(false)
  }

  const startInterview = async () => {
    try {
      setIsProcessing(true)

      // Create session
      const sessionResponse = await fetch('/api/openai/realtime/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: question._id }),
      })

      if (!sessionResponse.ok) {
        const error = await sessionResponse.json()
        throw new Error(error.error || 'Failed to create session')
      }

      const { sessionId: sid, clientSecret: secret } = await sessionResponse.json()
      setSessionId(sid)
      setClientSecret(secret)

      // Connect to OpenAI Realtime API WebSocket
      const wsUrl = `wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01&session_id=${sid}&client_secret=${secret}`
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        setIsProcessing(false) // Session created successfully
        
        // Initialize session
        ws.send(JSON.stringify({
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            instructions: 'You are conducting an interview. Be natural and engaging.',
            voice: 'alloy',
            input_audio_format: 'pcm16',
            output_audio_format: 'pcm16',
            turn_detection: {
              type: 'server_vad',
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 500,
            },
          },
        }))

        // Start audio input
        startAudioInput(ws).catch((error) => {
          console.error('Failed to start audio input:', error)
          toast.error('Failed to initialize microphone. Please check permissions.')
        })
        
        // Start timer
        const totalSeconds = durationMinutes * 60
        setTimeRemaining(totalSeconds)
        setIsInterviewActive(true)
        
        timerRef.current = setInterval(() => {
          setTimeRemaining(prev => {
            if (prev <= 1) {
              endInterview()
              return 0
            }
            return prev - 1
          })
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          handleRealtimeEvent(data)
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        toast.error('Connection error. Please try again.')
        cleanup()
      }

      ws.onclose = () => {
        setIsConnected(false)
        setIsInterviewActive(false)
      }

    } catch (error: any) {
      console.error('Error starting interview:', error)
      toast.error(error.message || 'Failed to start interview')
      setIsProcessing(false)
    }
  }

  const startAudioInput = async (ws: WebSocket): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) {
        throw new Error('AudioContext not supported in this browser')
      }

      const audioContext = new AudioContextClass()
      audioContextRef.current = audioContext

      // Create audio worklet for PCM16 conversion
      // Note: This is a simplified version. In production, you'd need a proper audio worklet processor
      const source = audioContext.createMediaStreamSource(stream)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)

      processor.onaudioprocess = (e) => {
        try {
          if (ws.readyState !== WebSocket.OPEN) {
            return // Don't send if WebSocket is not open
          }
          
          const inputData = e.inputBuffer.getChannelData(0)
          const pcm16 = new Int16Array(inputData.length)
          
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]))
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
          }

          // Send audio to OpenAI
          const base64Audio = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)))
          ws.send(JSON.stringify({
            type: 'input_audio_buffer.append',
            audio: base64Audio,
          }))
        } catch (error) {
          console.error('Error processing audio:', error)
        }
      }

      source.connect(processor)
      processor.connect(audioContext.destination)
      audioWorkletNodeRef.current = processor as any

    } catch (error: any) {
      console.error('Error starting audio input:', error)
      toast.error(error.message || 'Could not access microphone. Please check permissions.')
      throw error // Re-throw to allow caller to handle
    }
  }

  const handleRealtimeEvent = (event: any) => {
    try {
      switch (event.type) {
        case 'conversation.item.created':
          if (event.item?.type === 'message') {
            const role = event.item.role
            const content = event.item.content?.[0]?.transcript || event.item.content?.[0]?.text || ''
            if (content && (role === 'user' || role === 'assistant')) {
              setTranscript(prev => {
                // Check if entry already exists to avoid duplicates
                const exists = prev.some(entry => 
                  entry.role === role && entry.content === content
                )
                if (!exists && content.trim()) {
                  return [...prev, {
                    role: role as 'user' | 'assistant',
                    content: content.trim(),
                    timestamp: new Date(),
                  }]
                }
                return prev
              })
            }
          }
          break

        case 'conversation.item.input_audio_transcription.completed':
          if (event.item?.type === 'message' && event.item.role === 'user') {
            const content = event.item.content?.[0]?.transcript || ''
            if (content && content.trim()) {
              setTranscript(prev => {
                // Check if this transcript already exists
                const exists = prev.some(entry => 
                  entry.role === 'user' && entry.content === content.trim()
                )
                if (!exists) {
                  return [...prev, {
                    role: 'user',
                    content: content.trim(),
                    timestamp: new Date(),
                  }]
                }
                return prev
              })
            }
          }
          break

        case 'response.audio_transcript.delta':
          if (event.delta && typeof event.delta === 'string') {
            setTranscript(prev => {
              const lastEntry = prev[prev.length - 1]
              if (lastEntry && lastEntry.role === 'assistant') {
                // Append to existing assistant entry
                return prev.map((entry, idx) =>
                  idx === prev.length - 1
                    ? { ...entry, content: entry.content + event.delta }
                    : entry
                )
              } else {
                // Create new assistant entry
                return [...prev, {
                  role: 'assistant',
                  content: event.delta,
                  timestamp: new Date(),
                }]
              }
            })
          }
          break

        case 'response.audio_transcript.done':
          // Audio transcript complete - no action needed
          break

        case 'response.audio.delta':
          // Handle audio output - would need to play audio here
          // TODO: Implement audio playback
          break

        case 'error':
          console.error('Realtime API error:', event.error)
          toast.error(event.error?.message || 'Interview error occurred')
          break

        default:
          // Ignore unknown event types
          break
      }
    } catch (error) {
      console.error('Error handling realtime event:', error, event)
    }
  }

  const endInterview = async () => {
    // Stop timer and cleanup first
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setIsInterviewActive(false)
    
    // Cleanup resources
    cleanup()

    // Check if we have transcript data
    if (transcript.length === 0) {
      toast.error('No interview data recorded')
      setIsProcessing(false)
      return
    }

    setIsProcessing(true)

    try {
      // Generate feedback
      const transcriptText = transcript
        .map(entry => `${entry.role === 'user' ? 'You' : 'Interviewer'}: ${entry.content}`)
        .join('\n\n')

      const actualDuration = (durationMinutes * 60) - timeRemaining

      const feedbackResponse = await fetch('/api/openai/interview/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: question._id,
          transcript: transcriptText,
          duration: actualDuration > 0 ? actualDuration : 0,
        }),
      })

      if (!feedbackResponse.ok) {
        const errorData = await feedbackResponse.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(errorData.error || 'Failed to generate feedback')
      }

      const feedback = await feedbackResponse.json()

      // Save complete answer with feedback
      const answerData = {
        transcript: transcriptText,
        sessionId,
        feedback,
        duration: actualDuration,
        startedAt: new Date(Date.now() - actualDuration * 1000).toISOString(),
        endedAt: new Date().toISOString(),
      }
      
      onChange(JSON.stringify(answerData))

      toast.success('Interview completed! Feedback generated.')
    } catch (error: any) {
      console.error('Error ending interview:', error)
      toast.error(error.message || 'Failed to complete interview. Please try again.')
      
      // Still save transcript even if feedback generation fails
      if (transcript.length > 0) {
        const transcriptText = transcript
          .map(entry => `${entry.role === 'user' ? 'You' : 'Interviewer'}: ${entry.content}`)
          .join('\n\n')
        
        onChange(JSON.stringify({
          transcript: transcriptText,
          sessionId,
          duration: (durationMinutes * 60) - timeRemaining,
          error: 'Feedback generation failed',
        }))
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const interviewTypeLabel = {
    technical: 'Technical Interview',
    behavioral: 'Behavioral Interview',
    mixed: 'Mixed Interview',
    custom: 'Custom Interview',
  }[question.aiInterviewConfig?.interviewType || 'mixed']

  return (
    <div className="space-y-4">
      <div className="text-lg font-medium whitespace-pre-wrap">{formatPrompt(question.prompt)}</div>
      
      <div className="flex items-center gap-2 mb-4">
        <Badge variant="outline">{interviewTypeLabel.toUpperCase()}</Badge>
        <span className="text-sm text-gray-500">Max Score: {question.maxScore} points</span>
        <span className="text-sm text-gray-500">Duration: {durationMinutes} minutes</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            {isInterviewActive ? (
              <>
                <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                Interview in Progress
              </>
            ) : isConnected ? (
              'Interview Ready'
            ) : (
              'AI Interview'
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isInterviewActive && !isConnected && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Click &quot;Start Interview&quot; to begin your AI-powered interview session.
                The interview will last {durationMinutes} minutes.
              </p>
              <Button 
                onClick={startInterview} 
                disabled={isProcessing}
                className="w-full"
              >
                <Mic className="w-4 h-4 mr-2" />
                Start Interview
              </Button>
            </div>
          )}

          {isInterviewActive && (
            <>
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span className="font-mono text-lg font-semibold text-blue-600">
                    {formatTime(timeRemaining)}
                  </span>
                </div>
                <Button onClick={endInterview} variant="destructive" size="sm">
                  <Square className="w-4 h-4 mr-2" />
                  End Interview
                </Button>
              </div>

              <div className="border rounded-lg p-4 max-h-96 overflow-y-auto">
                <h3 className="font-semibold mb-2">Transcript</h3>
                <div className="space-y-3">
                  {transcript.length === 0 ? (
                    <p className="text-sm text-gray-500">Waiting for conversation to start...</p>
                  ) : (
                    transcript.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`p-2 rounded ${
                          entry.role === 'user'
                            ? 'bg-blue-50 ml-8'
                            : 'bg-gray-50 mr-8'
                        }`}
                      >
                        <div className="text-xs font-semibold mb-1">
                          {entry.role === 'user' ? 'You' : 'Interviewer'}
                        </div>
                        <div className="text-sm">{entry.content}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {isProcessing && (
            <div className="text-center py-4">
              <p className="text-sm text-gray-600">Processing interview...</p>
            </div>
          )}

          {value && !isInterviewActive && !isProcessing && (
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">Interview Completed</span>
              </div>
              <p className="text-sm text-green-600 mt-2">
                Your interview has been saved. Feedback will be available after submission.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

