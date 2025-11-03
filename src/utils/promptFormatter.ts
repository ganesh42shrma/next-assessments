/**
 * Utility functions for formatting question prompts
 * Handles HTML content, markdown-style formatting, and plain text
 */

/**
 * Format prompt text for display
 * Strips HTML, formats examples and constraints nicely
 */
export function formatPrompt(prompt: string): string {
  if (!prompt) return ''
  
  let formatted = prompt

  // First, decode HTML entities if any remain
  const entityMap: Record<string, string> = {
    '&quot;': '"',
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&apos;': "'",
    '&#39;': "'",
    '&#x27;': "'",
    '&#x2F;': '/',
    '&#x60;': '`',
    '&#x3D;': '=',
  }

  for (const [entity, replacement] of Object.entries(entityMap)) {
    formatted = formatted.replace(new RegExp(entity, 'gi'), replacement)
  }

  // Decode numeric HTML entities
  formatted = formatted.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
  formatted = formatted.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

  // Remove any remaining HTML tags
  formatted = formatted.replace(/<[^>]+>/g, '')

  // Clean up whitespace
  formatted = formatted.replace(/\n{3,}/g, '\n\n').trim()

  return formatted
}

/**
 * Format prompt for preview (truncated, used in listings)
 * Strips HTML and limits length
 */
export function formatPromptPreview(prompt: string, maxLength: number = 100): string {
  const formatted = formatPrompt(prompt)
  if (formatted.length <= maxLength) return formatted
  return formatted.substring(0, maxLength).trim() + '...'
}

