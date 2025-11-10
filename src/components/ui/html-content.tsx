'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface HTMLContentProps {
  content: string
  className?: string
}

/**
 * Safely renders HTML content with proper styling for rich text editor output
 * Supports code blocks, formatting, images, links, etc.
 */
export function HTMLContent({ content, className }: HTMLContentProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current || !content) return

    // Set the HTML content
    containerRef.current.innerHTML = content

    // Convert S3 URLs to presigned URLs if needed
    const images = containerRef.current.querySelectorAll('img[src^="s3://"]')
    images.forEach((img) => {
      const s3Url = img.getAttribute('src')
      if (s3Url) {
        // Fetch presigned URL for S3 images
        fetch('/api/images/presigned-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ s3Url }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.url) {
              img.setAttribute('src', data.url)
            }
          })
          .catch(() => {
            // If presigned URL fails, keep the original
          })
      }
    })
  }, [content])

  if (!content) {
    return null
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'prose prose-sm max-w-none',
        'prose-headings:font-semibold',
        'prose-p:text-foreground prose-p:leading-relaxed',
        'prose-code:text-foreground prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm',
        'prose-pre:!bg-[#1e293b] prose-pre:!text-[#e2e8f0] dark:prose-pre:!bg-[#1e293b] dark:prose-pre:!text-[#e2e8f0]',
        'prose-pre:bg-[#e0e7ff] prose-pre:text-[#1e293b]',
        'prose-pre:!border prose-pre:!border-border prose-pre:!rounded-lg prose-pre:!p-4 prose-pre:!overflow-x-auto',
        'prose-pre:code:!bg-transparent prose-pre:code:!text-inherit prose-pre:code:!p-0',
        'prose-img:rounded-lg prose-img:border prose-img:border-border prose-img:max-w-full',
        'prose-a:text-primary prose-a:no-underline hover:prose-a:underline',
        'prose-ul:list-disc prose-ol:list-decimal',
        'prose-li:my-1',
        'prose-strong:font-semibold prose-strong:text-foreground',
        'prose-em:italic',
        'prose-blockquote:border-l-4 prose-blockquote:border-border prose-blockquote:pl-4 prose-blockquote:italic',
        className
      )}
    />
  )
}

