'use client'

import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Deadline } from '@/lib/types'
import { formatLongDate } from '@/lib/date-utils'
import { DeadlineItem } from './deadline-item'

interface DayDialogProps {
  date: string | null
  deadlines: Deadline[]
  onClose: () => void
  onAdd: (date: string) => void
  onLoadResult: (deadline: Deadline) => void
  onEdit: (deadline: Deadline) => void
}

export function DayDialog({ date, deadlines, onClose, onAdd, onLoadResult, onEdit }: DayDialogProps) {
  if (!date) return null
  const dayDeadlines = deadlines.filter((d) => d.date === date)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="capitalize">{formatLongDate(date)}</DialogTitle>
          <DialogDescription>
            {dayDeadlines.length === 0
              ? 'Sin plazos este día.'
              : `${dayDeadlines.length} ${dayDeadlines.length === 1 ? 'plazo' : 'plazos'} este día.`}
          </DialogDescription>
        </DialogHeader>
        {dayDeadlines.length > 0 && (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {dayDeadlines.map((d) => (
              <DeadlineItem key={d.id} deadline={d} onLoadResult={onLoadResult} onEdit={onEdit} />
            ))}
          </ul>
        )}
        <Button onClick={() => onAdd(date)} className="w-full">
          <Plus className="size-4" />
          Agregar plazo este día
        </Button>
      </DialogContent>
    </Dialog>
  )
}
