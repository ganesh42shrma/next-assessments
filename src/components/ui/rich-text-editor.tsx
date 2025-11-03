'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Bold, Italic, Underline, Link as LinkIcon, List, ListOrdered, Heading1, Undo, Redo } from 'lucide-react'

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  className?: string
  placeholder?: string
}

export default function RichTextEditor({ value, onChange, className = '', placeholder }: RichTextEditorProps) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || ''
    }
  }, [value])

  const exec = (cmd: string, valueArg?: string) => {
    document.execCommand(cmd, false, valueArg)
    // reflect changes
    onChange(ref.current?.innerHTML || '')
  }

  const onInput = () => {
    onChange(ref.current?.innerHTML || '')
  }

  const addLink = () => {
    const url = window.prompt('Enter URL') || ''
    if (!url) return
    exec('createLink', url)
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2 mb-2">
        <Button type="button" variant="outline" size="sm" onClick={() => exec('bold')} title="Bold"><Bold className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('italic')} title="Italic"><Italic className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('underline')} title="Underline"><Underline className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={addLink} title="Insert link"><LinkIcon className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('insertUnorderedList')} title="Bullet list"><List className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('insertOrderedList')} title="Numbered list"><ListOrdered className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('formatBlock', '<h1>')} title="Heading"><Heading1 className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('undo')} title="Undo"><Undo className="w-4 h-4" /></Button>
        <Button type="button" variant="outline" size="sm" onClick={() => exec('redo')} title="Redo"><Redo className="w-4 h-4" /></Button>
      </div>
      <div
        ref={ref}
        data-placeholder={placeholder}
        onInput={onInput}
        className="min-h-[240px] rounded-md border p-3 bg-background focus:outline-none prose prose-sm max-w-none [&_[data-var]]:bg-yellow-50 [&_[data-var]]:px-1 [&_[data-var]]:rounded-sm"
        contentEditable
        suppressContentEditableWarning
      />
      <div className="text-xs text-muted-foreground mt-2">
        Tip: click variables to insert into the body: {' '}
        <Var name="{{name}}" onInsert={() => insertVar(ref, onChange, '{{name}}')} />{' '}
        <Var name="{{inviteLink}}" onInsert={() => insertVar(ref, onChange, '{{inviteLink}}')} />{' '}
        <Var name="{{loginLink}}" onInsert={() => insertVar(ref, onChange, '{{loginLink}}')} />{' '}
        <Var name="{{verificationLink}}" onInsert={() => insertVar(ref, onChange, '{{verificationLink}}')} />{' '}
        <Var name="{{resetLink}}" onInsert={() => insertVar(ref, onChange, '{{resetLink}}')} />
      </div>
    </div>
  )
}

function Var({ name, onInsert }: { name: string; onInsert: () => void }) {
  return (
    <button type="button" onClick={onInsert} className="underline hover:no-underline" title={`Insert ${name}`}>
      {name}
    </button>
  )
}

function insertVar(ref: React.RefObject<HTMLDivElement | null>, onChange: (html: string) => void, text: string) {
  if (!ref.current) return
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0) {
    ref.current.focus()
  }
  document.execCommand('insertText', false, text)
  onChange(ref.current.innerHTML)
}


