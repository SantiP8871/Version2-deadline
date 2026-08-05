'use client'

import { useEffect, useState } from 'react'
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react'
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
import type { Subject } from '@/lib/types'
import { careerLabel, currentPeriod, subjectColorFor } from '@/lib/types'
import { setCareer, useCareer } from '@/lib/store'

function newSubjectId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
}

interface CareerBadgeProps {
  /** Control externo del diálogo (para el setup inicial) */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Oculta el badge y solo renderiza el diálogo */
  hideBadge?: boolean
}

export function CareerBadge({ open: controlledOpen, onOpenChange, hideBadge }: CareerBadgeProps) {
  const career = useCareer()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen

  const [name, setName] = useState(career.name)
  const [year, setYear] = useState(String(career.year))
  const [semester, setSemester] = useState(String(career.semester))
  const [totalYears, setTotalYears] = useState(String(career.totalYears))
  const [subjects, setSubjects] = useState<Subject[]>(career.subjects)
  const [newSubject, setNewSubject] = useState('')
  const [newProfessor, setNewProfessor] = useState('')

  useEffect(() => {
    if (open) {
      setName(career.name)
      setYear(String(career.year))
      setSemester(String(career.semester))
      setTotalYears(String(career.totalYears))
      setSubjects(career.subjects)
      setNewSubject('')
      setNewProfessor('')
    }
  }, [open, career])

  const addSubject = () => {
    const trimmed = newSubject.trim()
    if (!trimmed) return
    setSubjects((prev) => [
      ...prev,
      {
        id: newSubjectId(),
        name: trimmed,
        professor: newProfessor.trim() || undefined,
        color: subjectColorFor(prev.length),
        kind: 'materia',
        period: currentPeriod(career),
        grades: [],
        statusOverride: null,
      },
    ])
    setNewSubject('')
    setNewProfessor('')
  }

  const renameSubject = (id: string, next: string) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, name: next } : s)))
  }

  const setSubjectProfessor = (id: string, next: string) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, professor: next } : s)))
  }

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const total = Math.max(1, Math.min(10, Number(totalYears) || 3))
    const y = Math.max(1, Math.min(total, Number(year) || 1))
    setCareer({
      ...career,
      name: name.trim(),
      year: y,
      semester: semester === '2' ? 2 : 1,
      totalYears: total,
      subjects: subjects
        .map((s) => ({ ...s, name: s.name.trim(), professor: s.professor?.trim() || undefined }))
        .filter((s) => s.name.length > 0),
    })
    setOpen(false)
  }

  return (
    <>
      {!hideBadge && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group inline-flex max-w-full items-center gap-1.5 rounded-full border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          title="Configurar carrera"
        >
          <GraduationCap className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">
            {career.subjects.length === 0 ? 'Configurar carrera' : careerLabel(career)}
          </span>
          <Pencil
            className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
          <span className="sr-only">Configurar carrera</span>
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurar carrera</DialogTitle>
            <DialogDescription>
              Definí tu carrera y tus materias. Podés editarlas en cualquier momento sin perder
              los plazos ya cargados.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="career-name">Nombre de la carrera</Label>
              <Input
                id="career-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Tecnicatura en Desarrollo de Software"
                maxLength={80}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="career-total">Duración (años)</Label>
                <Input
                  id="career-total"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={totalYears}
                  onChange={(e) => setTotalYears(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="career-year">Año actual</Label>
                <Input
                  id="career-year"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="career-semester">Cuatrim.</Label>
                <Select value={semester} onValueChange={(v) => setSemester(v ?? '1')}>
                  <SelectTrigger id="career-semester" className="w-full">
                    <SelectValue>{(value) => (value === '2' ? '2°' : '1°')}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1°</SelectItem>
                    <SelectItem value="2">2°</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Materias ({subjects.length})</Label>
              {subjects.length === 0 && (
                <p className="text-xs text-muted-foreground text-pretty">
                  Agregá al menos una materia para poder cargar plazos.
                </p>
              )}
              <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
                {subjects.map((s) => (
                  <li key={s.id} className="flex flex-col gap-1 rounded-md border p-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                        aria-hidden="true"
                      />
                      <Input
                        value={s.name}
                        onChange={(e) => renameSubject(s.id, e.target.value)}
                        maxLength={60}
                        aria-label={`Nombre de la materia ${s.name}`}
                        className="h-8"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeSubject(s.id)}
                        aria-label={`Eliminar materia ${s.name}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <Input
                      value={s.professor ?? ''}
                      onChange={(e) => setSubjectProfessor(s.id, e.target.value)}
                      placeholder="Profesor/a (opcional)"
                      maxLength={60}
                      aria-label={`Profesor de ${s.name}`}
                      className="ml-5 h-7 text-xs"
                    />
                  </li>
                ))}
              </ul>
              <div className="flex items-center gap-2">
                <Input
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                      e.preventDefault()
                      addSubject()
                    }
                  }}
                  placeholder="Nueva materia…"
                  maxLength={60}
                  aria-label="Nombre de la nueva materia"
                  className="h-8"
                />
                <Input
                  value={newProfessor}
                  onChange={(e) => setNewProfessor(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                      e.preventDefault()
                      addSubject()
                    }
                  }}
                  placeholder="Profesor/a (opcional)"
                  maxLength={60}
                  aria-label="Profesor de la nueva materia"
                  className="h-8"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 shrink-0 gap-1 px-2"
                  onClick={addSubject}
                  disabled={!newSubject.trim()}
                >
                  <Plus className="size-3.5" />
                  Agregar
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
