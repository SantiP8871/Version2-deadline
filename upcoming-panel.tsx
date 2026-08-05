'use client'

import { useEffect, useState } from 'react'
import { User, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  Deadline,
  DeadlineMode,
  DeadlineModality,
  DeadlineType,
  Importance,
  SubjectId,
} from '@/lib/types'
import {
  DEADLINE_TYPES,
  IMPORTANCE_LEVELS,
  LINKED_TYPES,
  MODALITY_OPTIONS,
  typeAllowsModality,
} from '@/lib/types'
import { addDeadline, updateDeadline, useCareer } from '@/lib/store'
import { todayISO } from '@/lib/date-utils'

const IMPORTANCE_COLORS: Record<Importance, string> = {
  bajo: 'var(--imp-bajo)',
  medio: 'var(--imp-medio)',
  alto: 'var(--imp-alto)',
  critico: 'var(--imp-critico)',
}

interface DeadlineFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Deadline | null
  defaultDate?: string | null
}

export function DeadlineForm({ open, onOpenChange, editing, defaultDate }: DeadlineFormProps) {
  const { subjects } = useCareer()
  const [subjectId, setSubjectId] = useState<SubjectId>('')
  const [type, setType] = useState<DeadlineType>('tp')
  const [date, setDate] = useState(todayISO())
  const [importance, setImportance] = useState<Importance>('medio')
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<DeadlineMode>('individual')
  const [assignedPart, setAssignedPart] = useState('')
  const [modality, setModality] = useState<DeadlineModality | null>(null)
  const [mandatoryPass, setMandatoryPass] = useState(false)

  useEffect(() => {
    if (open) {
      if (editing) {
        setSubjectId(editing.subjectId)
        setType(editing.type)
        setDate(editing.date)
        setImportance(editing.importance)
        setTitle(editing.title)
        setMode(editing.mode)
        setAssignedPart(editing.assignedPart ?? '')
        setModality(editing.modality)
        setMandatoryPass(editing.mandatoryPass)
      } else {
        setSubjectId(subjects[0]?.id ?? '')
        setType('tp')
        setDate(defaultDate ?? todayISO())
        setImportance('medio')
        setTitle('')
        setMode('individual')
        setAssignedPart('')
        setModality(null)
        setMandatoryPass(false)
      }
    }
  }, [open, editing, defaultDate, subjects])

  // Recuperatorio/Final solo se crean desde el flujo de reprobado, pero si se
  // edita uno existente, su tipo debe seguir disponible en el selector.
  const isLinkedType = type === 'recuperatorio' || type === 'final'
  const typeOptions = isLinkedType
    ? [...DEADLINE_TYPES, ...LINKED_TYPES.filter((t) => t.id === type)]
    : [...DEADLINE_TYPES]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!date || !subjectId) return
    const part = mode === 'grupal' ? assignedPart.trim() || null : null
    const finalModality = typeAllowsModality(type) ? modality : null
    if (editing) {
      updateDeadline(editing.id, {
        subjectId,
        type,
        date,
        importance,
        title: title.trim(),
        mode,
        assignedPart: part,
        modality: finalModality,
        mandatoryPass,
      })
    } else {
      addDeadline({
        subjectId,
        type,
        date,
        importance,
        title: title.trim(),
        mode,
        assignedPart: part,
        linkedToId: null,
        modality: finalModality,
        mandatoryPass,
      })
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Editar plazo' : 'Nuevo plazo'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Modificá los datos del plazo.'
              : 'Cargá una entrega o examen en segundos.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="subject">Materia</Label>
            <Select value={subjectId} onValueChange={(v) => setSubjectId((v as SubjectId) ?? '')}>
              <SelectTrigger id="subject" className="w-full">
                <SelectValue placeholder="Elegí una materia">
                  {(value) => {
                    const s = subjects.find((sub) => sub.id === value)
                    if (!s) return 'Elegí una materia'
                    return (
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.name}
                      </span>
                    )
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="type">Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as DeadlineType)}>
                <SelectTrigger id="type" className="w-full">
                  <SelectValue>
                    {(value) => typeOptions.find((t) => t.id === value)?.label ?? ''}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="date">Fecha</Label>
              <Input
                id="date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Plazo</Label>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Individual o grupal">
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'individual'}
                onClick={() => setMode('individual')}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'individual'
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-input text-muted-foreground hover:text-foreground'
                }`}
              >
                <User className="size-3.5" />
                Individual
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'grupal'}
                onClick={() => setMode('grupal')}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'grupal'
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-input text-muted-foreground hover:text-foreground'
                }`}
              >
                <Users className="size-3.5" />
                Grupal
              </button>
            </div>
          </div>

          {mode === 'grupal' && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="assigned-part">Mi parte / tema asignado</Label>
              <Input
                id="assigned-part"
                value={assignedPart}
                onChange={(e) => setAssignedPart(e.target.value)}
                placeholder="Ej: Diagrama de clases"
                maxLength={60}
              />
              <p className="text-xs text-muted-foreground text-pretty">
                La fecha es la entrega del grupo; lo que trackeás como pendiente es tu parte.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label>Importancia</Label>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Importancia">
              {IMPORTANCE_LEVELS.map((level) => {
                const active = importance === level.id
                return (
                  <button
                    key={level.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setImportance(level.id)}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-transparent text-on-accent'
                        : 'border-input text-muted-foreground hover:text-foreground'
                    }`}
                    style={active ? { backgroundColor: IMPORTANCE_COLORS[level.id] } : undefined}
                  >
                    {level.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="title">
              Título <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: TP 3 — Listas enlazadas"
              maxLength={60}
            />
          </div>

          {typeAllowsModality(type) && (
            <div className="flex flex-col gap-2">
              <Label>
                Modalidad <span className="text-muted-foreground">(opcional)</span>
              </Label>
              <div
                className="grid grid-cols-2 gap-2"
                role="radiogroup"
                aria-label="Oral o escrito"
              >
                {MODALITY_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={modality === m.id}
                    onClick={() => setModality(modality === m.id ? null : m.id)}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                      modality === m.id
                        ? 'border-primary bg-primary/15 text-foreground'
                        : 'border-input text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={mandatoryPass}
              onChange={(e) => setMandatoryPass(e.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              Obligatorio aprobar para promocionar
              <span className="block text-xs text-muted-foreground text-pretty">
                Aunque no lleve nota — si lo marcás Reprobado, la materia no va a poder
                promocionar hasta que lo apruebes.
              </span>
            </span>
          </label>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">{editing ? 'Guardar cambios' : 'Agregar plazo'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
