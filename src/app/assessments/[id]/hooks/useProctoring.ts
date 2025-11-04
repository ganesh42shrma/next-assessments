'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

type ProctoringOptions = {
  requireFullscreen?: boolean
  disableContextMenu?: boolean
  disableClipboard?: boolean
  submissionId?: string
  onMaxViolations?: () => void
}

type ProctoringEvent = {
  type: string
  timestamp: number
  details?: Record<string, unknown>
}

const MAX_VIOLATIONS = 5

export function useProctoring(options: ProctoringOptions = {}) {
  const { 
    requireFullscreen = true, 
    disableContextMenu = true, 
    disableClipboard = true,
    submissionId,
    onMaxViolations 
  } = options

  const [violations, setViolations] = useState<number>(0)
  const eventsRef = useRef<ProctoringEvent[]>([])
  const hasTriggeredMaxViolations = useRef(false)
  const onMaxViolationsRef = useRef(onMaxViolations)
  const submissionIdRef = useRef(submissionId)
  
  // Keep the refs updated with the latest values
  useEffect(() => {
    onMaxViolationsRef.current = onMaxViolations
  }, [onMaxViolations])
  
  useEffect(() => {
    submissionIdRef.current = submissionId
  }, [submissionId])
  
  const saveViolationsToBackend = async (violationCount: number, details: ProctoringEvent[]) => {
    if (!submissionIdRef.current) return
    
    try {
      await fetch('/api/attempts/save-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: submissionIdRef.current,
          proctoringViolations: violationCount,
          violationDetails: details,
        }),
      })
    } catch (error) {
      console.error('Failed to save violations:', error)
    }
  }
  
  const increment = (evt: ProctoringEvent, message?: string) => {
    eventsRef.current.push(evt)
    const newCount = eventsRef.current.length
    setViolations(newCount)
    
    console.log(`Proctoring violation detected: ${evt.type}, total count: ${newCount}`)
    
    if (message) toast.warning(message)
    
    // Save violations to backend
    saveViolationsToBackend(newCount, eventsRef.current)
    
    // Check if max violations reached
    if (newCount >= MAX_VIOLATIONS && !hasTriggeredMaxViolations.current) {
      console.log(`MAX VIOLATIONS REACHED (${newCount}/${MAX_VIOLATIONS}) - triggering auto-submit`)
      hasTriggeredMaxViolations.current = true
      toast.error(`Maximum violations (${MAX_VIOLATIONS}) reached. Assessment will be submitted automatically.`, {
        duration: 5000,
      })
      
      // Call the callback using the ref to get the latest version
      if (onMaxViolationsRef.current) {
        console.log('Calling onMaxViolations callback...')
        // Small delay to let toast render
        setTimeout(() => {
          console.log('Executing onMaxViolations callback now')
          onMaxViolationsRef.current?.()
        }, 1000)
      } else {
        console.error('onMaxViolations callback is not defined!')
      }
    }
  }

  const enterFullscreen = async () => {
    try {
      const el = document.documentElement as any
      if (el.requestFullscreen) await el.requestFullscreen()
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
    } catch {}
  }

  // Auto-enter fullscreen on mount
  useEffect(() => {
    if (requireFullscreen) {
      enterFullscreen()
    }
  }, [requireFullscreen])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        increment({ type: 'tab_hidden', timestamp: Date.now() }, 'Tab change detected')
      }
    }

    const onWindowBlur = () => {
      increment({ type: 'window_blur', timestamp: Date.now() }, 'Window focus lost')
    }

    const onContextMenu = (e: MouseEvent) => {
      if (disableContextMenu) {
        e.preventDefault()
        increment({ type: 'context_menu', timestamp: Date.now() })
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const isCopy = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c'
      const isPaste = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v'
      const isCut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x'
      if (disableClipboard && (isCopy || isPaste || isCut)) {
        e.preventDefault()
        increment({ type: 'clipboard', timestamp: Date.now(), details: { key: e.key } }, 'Clipboard action blocked')
      }
    }

    const onFullscreenChange = () => {
      if (requireFullscreen) {
        const inFs = !!(document.fullscreenElement || (document as any).webkitFullscreenElement)
        if (!inFs) {
          increment({ type: 'exit_fullscreen', timestamp: Date.now() }, 'Exited fullscreen')
        }
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    if (disableContextMenu) document.addEventListener('contextmenu', onContextMenu)
    if (disableClipboard) document.addEventListener('keydown', onKeyDown, { capture: true })
    if (requireFullscreen) document.addEventListener('fullscreenchange', onFullscreenChange)
    // Safari
    if (requireFullscreen) document.addEventListener('webkitfullscreenchange', onFullscreenChange as any)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
      if (disableContextMenu) document.removeEventListener('contextmenu', onContextMenu)
      if (disableClipboard) document.removeEventListener('keydown', onKeyDown, { capture: true } as any)
      if (requireFullscreen) document.removeEventListener('fullscreenchange', onFullscreenChange)
      if (requireFullscreen) document.removeEventListener('webkitfullscreenchange', onFullscreenChange as any)
    }
  }, [requireFullscreen, disableContextMenu, disableClipboard])

  return {
    violations,
    getEvents: () => eventsRef.current,
    enterFullscreen,
  }
}


