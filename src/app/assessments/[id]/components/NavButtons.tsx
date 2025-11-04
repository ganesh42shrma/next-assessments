'use client'

import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  canPrev: boolean
  isLast: boolean
  onPrev: () => void
  onNext: () => void
  onSubmitOpen: () => void
  isSubmitting: boolean
}

export default function NavButtons({ canPrev, isLast, onPrev, onNext, onSubmitOpen, isSubmitting }: Props) {
  return (
    <div className="flex justify-between">
      <Button variant="outline" onClick={onPrev} disabled={!canPrev}>
        <ChevronLeft className="w-4 h-4 mr-2" />
        Previous
      </Button>
      <div className="flex gap-2">
        {isLast ? (
          <Button onClick={onSubmitOpen} disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Assessment'}
          </Button>
        ) : (
          <Button onClick={onNext}>
            Next
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        )}
      </div>
    </div>
  )
}


