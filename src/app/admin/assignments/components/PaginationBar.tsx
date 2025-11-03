'use client'

import { Button } from '@/components/ui/button'

interface Props {
  page: number
  pages: number
  fetching: boolean
  onPrev: () => void
  onNext: () => void
}

export default function PaginationBar({ page, pages, fetching, onPrev, onNext }: Props) {
  if (pages <= 1) return null
  return (
    <div className="mt-6 flex justify-center">
      <div className="flex gap-2">
        <Button variant="outline" disabled={fetching || page === 1} onClick={onPrev}>
          Previous
        </Button>
        <span className="px-4 py-2 text-sm">Page {page} of {pages}</span>
        <Button variant="outline" disabled={fetching || page === pages} onClick={onNext}>
          Next
        </Button>
      </div>
    </div>
  )
}


