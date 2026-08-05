'use client'

import { BookOpen } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SubjectId } from '@/lib/types'
import { useCareer } from '@/lib/store'

interface SubjectFilterProps {
  selected: SubjectId | null
  onSelect: (id: SubjectId | null) => void
}

const ALL = 'todas'

export function SubjectFilter({ selected, onSelect }: SubjectFilterProps) {
  const { subjects } = useCareer()

  return (
    <div className="flex items-center gap-2">
      <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <Select
        value={selected ?? ALL}
        onValueChange={(v) => onSelect(v === ALL || v == null ? null : (v as SubjectId))}
      >
        <SelectTrigger className="w-full max-w-xs" aria-label="Filtrar por materia">
          <SelectValue>
            {() => {
              const subject = subjects.find((s) => s.id === selected)
              if (!subject) return 'Todas las materias'
              return (
                <>
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
                  {subject.name}
                </>
              )
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todas las materias</SelectItem>
          {subjects.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
