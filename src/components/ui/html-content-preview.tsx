'use client'

import { useMemo } from 'react'
import { cn } from '@/lib/utils'

interface HTMLContentPreviewProps {
  content: string
  maxLength?: number
  className?: string
}

/**
 * Renders HTML content with truncation for previews
 * Strips HTML tags and limits character length
 */
export function HTMLContentPreview({ content, maxLength = 100, className }: HTMLContentPreviewProps) {
  const previewText = useMemo(() => {
    if (!content) return ''

    // Simple HTML tag removal using regex (works in SSR)
    let textContent = content
      .replace(/<[^>]+>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
      .replace(/&quot;/g, '"') // Replace &quot; with "
      .replace(/&amp;/g, '&') // Replace &amp; with &
      .replace(/&lt;/g, '<') // Replace &lt; with <
      .replace(/&gt;/g, '>') // Replace &gt; with >
      .replace(/&#39;/g, "'") // Replace &#39; with '
      .replace(/&apos;/g, "'") // Replace &apos; with '
      .trim()

    // Truncate if needed
    if (textContent.length > maxLength) {
      textContent = textContent.substring(0, maxLength).trim() + '...'
    }

    return textContent
  }, [content, maxLength])

  if (!previewText) {
    return null
  }

  return (
    <span className={cn('text-sm', className)}>
      {previewText}
    </span>
  )
}

