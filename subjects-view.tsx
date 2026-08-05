'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Link2, XCircle } from 'lucide-react'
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
import type { Deadline } from '@/lib/types'
import { deadlineName, getTypeLabel, LINKED_TYPES } from '@/lib/types'
import { addDeadline, getSubject, updateDeadline } from '@/lib/store'

interface ResultDialogProps {
  deadline: Deadline | null
  onClose: () => void
}

export function ResultDialog({ deadline, onClose }: ResultDialogProps) {
  const [result, setResult] = useState<'aprobado' | 'reprobado'>('aprobado')
  const [grade, setGrade] = useState('')
  const [countsTowardAverage, setCountsTowardAverage] = useState(true)
  const [createLinked, setCreateLinked] = useState(false)
  const [linkedType, setLinkedType] = useState<'recuperatorio' | 'final'>('recuperatorio')
  const [linkedDate, setLinkedDate] = useState('')

  useEffect(() => {
    if (deadline) {
      setResult(deadline.result ?? 'aprobado')
      setGrade(deadline.grade != null ? String(deadline.grade) : '')
      setCountsTowardAverage(deadline.countsTowardAverage !== false)
      setCreateLinked(false)
      setLinkedType('recuperatorio')
      setLinkedDate('')
    }
  }, [deadline])

  if (!deadline) return null

  const subject = getSubject(deadline.subjectId)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (result === 'reprobado' && createLinked && !linkedDate) return
    const parsed = grade.trim() === '' ? null : Number(grade)
    const finalGrade = parsed != null && !Number.isNaN(parsed) ? parsed : null
    updateDeadline(deadline.id, {
      status: 'cumplido',
      result,
      grade: finalGrade,
      countsTowardAverage: finalGrade != null ? countsTowardAverage : true,
    })
    if (result === 'reprobado' && createLinked && linkedDate) {
      // Nueva instancia vinculada: hereda materia, modalidad y obligatoriedad
      // (y, si aplica, tema/parte asignada)
      addDeadline({
        title: '',
        subjectId: deadline.subjectId,
        type: linkedType,
        date: linkedDate,
        importance: deadline.importance,
        mode: deadline.mode,
        assignedPart: deadline.assignedPart,
        linkedToId: deadline.id,
        modality: deadline.modality,
        mandatoryPass: deadline.mandatoryPass,
      })
    }
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Registrar resultado</DialogTitle>
          <DialogDescription>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: subject.color }} />
              {subject.name} · {getTypeLabel(deadline.type)}
              {deadline.title ? ` — ${deadline.title}` : ''}
            </span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Resultado">
            <button
              type="button"
              role="radio"
              aria-checked={result === 'aprobado'}
              onClick={() => setResult('aprobado')}
              className={`flex items-center justify-center gap-2 rounded-md border px-3 py-3 text-sm font-medium transition-colors ${
                result === 'aprobado'
                  ? 'border-transparent bg-success text-on-accent'
                  : 'border-input text-muted-foreground hover:text-foreground'
              }`}
            >
              <CheckCircle2 className="size-4" />
              Aprobado
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={result === 'reprobado'}
              onClick={() => setResult('reprobado')}
              className={`flex items-center justify-center gap-2 rounded-md border px-3 py-3 text-sm font-medium transition-colors ${
                result === 'reprobado'
                  ? 'border-transparent bg-destructive text-on-accent'
                  : 'border-input text-muted-foreground hover:text-foreground'
              }`}
            >
              <XCircle className="size-4" />
              Reprobado
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="grade">
              Nota <span className="text-muted-foreground">(opcional — muchos TP no llevan nota)</span>
            </Label>
            <Input
              id="grade"
              type="number"
              min={1}
              max={10}
              step="0.5"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="Ej: 8"
            />
          </div>

          {grade.trim() !== '' && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={countsTowardAverage}
                onChange={(e) => setCountsTowardAverage(e.target.checked)}
                className="size-4 accent-primary"
              />
              Contar esta nota para el promedio de la materia
            </label>
          )}

          {deadline.mandatoryPass && result === 'reprobado' && (
            <p className="rounded-lg bg-warning/10 p-2.5 text-xs font-medium text-warning text-pretty">
              Este plazo es obligatorio para promocionar: si lo guardás como Reprobado, la materia
              no va a poder promocionar hasta que lo apruebes.
            </p>
          )}

          {result === 'reprobado' && (
            <div className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={createLinked}
                  onChange={(e) => setCreateLinked(e.target.checked)}
                  className="size-4 accent-primary"
                />
                <Link2 className="size-4 text-muted-foreground" aria-hidden="true" />
                Crear plazo vinculado
              </label>
              {createLinked && (
                <>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de plazo vinculado">
                    {LINKED_TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={linkedType === t.id}
                        onClick={() => setLinkedType(t.id)}
                        className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                          linkedType === t.id
                            ? 'border-primary bg-primary/15 text-foreground'
                            : 'border-input text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="linked-date">Nueva fecha</Label>
                    <Input
                      id="linked-date"
                      type="date"
                      required
                      value={linkedDate}
                      onChange={(e) => setLinkedDate(e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-pretty">
                    Se creará &quot;{linkedType === 'recuperatorio' ? 'Recuperatorio' : 'Final'} de{' '}
                    {deadlineName(deadline)}&quot; heredando materia
                    {deadline.mode === 'grupal' && deadline.assignedPart ? ' y tu parte asignada' : ''}.
                  </p>
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">Guardar resultado</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
