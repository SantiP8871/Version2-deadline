'use client'

import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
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
import type { DaySchedule, GradeConfig, Subject, SubjectKind, TimeSlot } from '@/lib/types'
import {
  careerLabel,
  currentPeriod,
  formatSchedule,
  subjectColorFor,
  subjectKindLabel,
} from '@/lib/types'
import { setCareer, useCareer } from '@/lib/store'

function newSubjectId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
}

function clampGrade(raw: string, fallback: number): number {
  const n = Number(raw)
  if (Number.isNaN(n)) return fallback
  return Math.max(1, Math.min(10, n))
}

const dayLabels = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
} as const

interface CareerBadgeProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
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

  // Paso 2: detalle de materia
  const [step, setStep] = useState<'list' | 'details'>('list')
  const [draftId, setDraftId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [draftProfessor, setDraftProfessor] = useState('')
  const [draftKind, setDraftKind] = useState<SubjectKind>('materia')
  const [draftPromo, setDraftPromo] = useState(String(career.gradeConfig.promocion))
  const [draftReg, setDraftReg] = useState(String(career.gradeConfig.regular))
  const [draftSlots, setDraftSlots] = useState<TimeSlot[]>([])
  const [draftNewSlot, setDraftNewSlot] = useState<TimeSlot>({
    days: [],
    startTime: null,
    endTime: null,
  })

  useEffect(() => {
    if (open) {
      setName(career.name)
      setYear(String(career.year))
      setSemester(String(career.semester))
      setTotalYears(String(career.totalYears))
      setSubjects(career.subjects)
      setNewSubject('')
      setStep('list')
    }
  }, [open, career])

  const openDetailsForNew = () => {
    const trimmed = newSubject.trim()
    if (!trimmed) return
    setDraftId(null)
    setDraftName(trimmed)
    setDraftProfessor('')
    setDraftKind('materia')
    setDraftPromo(String(career.gradeConfig.promocion))
    setDraftReg(String(career.gradeConfig.regular))
    setDraftSlots([])
    setDraftNewSlot({ days: [], startTime: null, endTime: null })
    setStep('details')
  }

  const openDetailsForExisting = (s: Subject) => {
    setDraftId(s.id)
    setDraftName(s.name)
    setDraftProfessor(s.professor ?? '')
    setDraftKind(s.kind ?? 'materia')
    setDraftPromo(String(s.gradeConfig?.promocion ?? career.gradeConfig.promocion))
    setDraftReg(String(s.gradeConfig?.regular ?? career.gradeConfig.regular))
    setDraftSlots(s.schedule?.slots ?? [])
    setDraftNewSlot({ days: [], startTime: null, endTime: null })
    setStep('details')
  }

  const toggleDayInNewSlot = (day: TimeSlot['days'][number]) => {
    setDraftNewSlot((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day].sort(
            (a, b) =>
              ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].indexOf(a) -
              ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].indexOf(b),
          ),
    }))
  }

  const addSlot = () => {
    if (draftNewSlot.days.length === 0) return
    setDraftSlots((prev) => [...prev, { ...draftNewSlot }])
    setDraftNewSlot({ days: [], startTime: null, endTime: null })
  }

  const removeSlot = (idx: number) => {
    setDraftSlots((prev) => prev.filter((_, i) => i !== idx))
  }

  const confirmDetails = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = draftName.trim()
    if (!trimmedName) return
    const p = clampGrade(draftPromo, career.gradeConfig.promocion)
    const r = Math.min(p, clampGrade(draftReg, career.gradeConfig.regular))
    const usesDefault = p === career.gradeConfig.promocion && r === career.gradeConfig.regular
    const ownConfig: GradeConfig | null = usesDefault ? null : { promocion: p, regular: r }
    const scheduleData: DaySchedule | null = draftSlots.length > 0 ? { slots: draftSlots } : null

    if (draftId == null) {
      setSubjects((prev) => [
        ...prev,
        {
          id: newSubjectId(),
          name: trimmedName,
          professor: draftProfessor.trim() || undefined,
          color: subjectColorFor(prev.length),
          kind: draftKind,
          period: currentPeriod(career),
          grades: [],
          statusOverride: null,
          gradeConfig: ownConfig,
          schedule: scheduleData,
        },
      ])
    } else {
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === draftId
            ? {
                ...s,
                name: trimmedName,
                professor: draftProfessor.trim() || undefined,
                kind: draftKind,
                gradeConfig: ownConfig,
                schedule: scheduleData,
              }
            : s,
        ),
      )
    }
    setNewSubject('')
    setStep('list')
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
      subjects: subjects.filter((s) => s.name.trim().length > 0),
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
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          {step === 'list' ? (
            <>
              <DialogHeader>
                <DialogTitle>Configurar carrera</DialogTitle>
                <DialogDescription>
                  Definí tu carrera y tus materias. Podés editarlas en cualquier momento sin
                  perder los plazos ya cargados.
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

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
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
                    <Label htmlFor="career-semester">Cuatrimestre</Label>
                    <Select value={semester} onValueChange={(v) => setSemester(v ?? '1')}>
                      <SelectTrigger id="career-semester">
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
                  <ul className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
                    {subjects.map((s) => (
                      <li key={s.id} className="flex items-start gap-2 rounded-md border p-2">
                        <span
                          className="mt-1 size-3 shrink-0 rounded-full"
                          style={{ backgroundColor: s.color }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{s.name}</p>
                          <p className="text-[0.7rem] text-muted-foreground">
                            {subjectKindLabel(s.kind)}
                            {s.professor ? ` · Prof. ${s.professor}` : ''}
                          </p>
                          {s.schedule && (
                            <p className="text-[0.7rem] text-muted-foreground">
                              {formatSchedule(s.schedule)}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground"
                            onClick={() => openDetailsForExisting(s)}
                            aria-label={`Editar materia ${s.name}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => removeSubject(s.id)}
                            aria-label={`Eliminar materia ${s.name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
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
                          openDetailsForNew()
                        }
                      }}
                      placeholder="Nueva materia…"
                      maxLength={60}
                      aria-label="Nombre de la nueva materia"
                      className="h-8"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 gap-1 px-2"
                      onClick={openDetailsForNew}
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
            </>
          ) : (
            <>
              <DialogHeader>
                <button
                  type="button"
                  onClick={() => setStep('list')}
                  className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Volver
                </button>
                <DialogTitle>{draftId == null ? 'Nueva materia' : 'Editar materia'}</DialogTitle>
                <DialogDescription>
                  Completá los datos. Podés dejar lo que no sepas para más adelante.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={confirmDetails} className="flex flex-col gap-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                      Identificación
                    </h3>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1">
                        <Label htmlFor="draft-name" className="text-sm">
                          Nombre
                        </Label>
                        <Input
                          id="draft-name"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          maxLength={60}
                          autoFocus
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor="draft-professor" className="text-sm">
                          Profesor/a <span className="text-muted-foreground">(opcional)</span>
                        </Label>
                        <Input
                          id="draft-professor"
                          value={draftProfessor}
                          onChange={(e) => setDraftProfessor(e.target.value)}
                          placeholder="Ej: María Gómez"
                          maxLength={60}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                      Clasificación
                    </h3>
                    <div className="grid grid-cols-2 gap-2" role="radiogroup">
                      {(['materia', 'taller'] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={draftKind === k}
                          onClick={() => setDraftKind(k)}
                          className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                            draftKind === k
                              ? 'border-primary bg-primary/15 text-foreground'
                              : 'border-input text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {subjectKindLabel(k)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                      Horarios
                    </h3>
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-col gap-2">
                        <Label className="text-xs font-medium">Días</Label>
                        <div className="flex flex-wrap gap-1">
                          {(['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const).map(
                            (day) => (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleDayInNewSlot(day)}
                                className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                                  draftNewSlot.days.includes(day)
                                    ? 'bg-primary text-primary-foreground'
                                    : 'border border-input bg-background text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                {dayLabels[day].slice(0, 3)}
                              </button>
                            ),
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="slot-start" className="text-xs">
                            Inicio
                          </Label>
                          <Input
                            id="slot-start"
                            type="time"
                            value={draftNewSlot.startTime ?? ''}
                            onChange={(e) =>
                              setDraftNewSlot((prev) => ({
                                ...prev,
                                startTime: e.target.value || null,
                              }))
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="slot-end" className="text-xs">
                            Fin
                          </Label>
                          <Input
                            id="slot-end"
                            type="time"
                            value={draftNewSlot.endTime ?? ''}
                            onChange={(e) =>
                              setDraftNewSlot((prev) => ({
                                ...prev,
                                endTime: e.target.value || null,
                              }))
                            }
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={addSlot}
                        disabled={draftNewSlot.days.length === 0}
                      >
                        <Plus className="size-3.5" />
                        Agregar franja horaria
                      </Button>

                      {draftSlots.length > 0 && (
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs font-medium">Franjas agregadas:</Label>
                          <ul className="flex flex-col gap-1">
                            {draftSlots.map((slot, idx) => (
                              <li
                                key={idx}
                                className="flex items-center justify-between rounded-md bg-secondary/50 px-2 py-1.5 text-xs"
                              >
                                <span>
                                  {slot.days
                                    .map((d) => dayLabels[d].slice(0, 3))
                                    .join('-')}{' '}
                                  {slot.startTime && slot.endTime ? `${slot.startTime}-${slot.endTime}` : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removeSlot(idx)}
                                  className="text-muted-foreground hover:text-destructive"
                                  aria-label="Eliminar franja"
                                >
                                  <X className="size-3" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                      Condiciones de promoción
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <Label htmlFor="draft-promo" className="text-xs">
                          Promociona ≥
                        </Label>
                        <Input
                          id="draft-promo"
                          type="number"
                          min={1}
                          max={10}
                          step="0.5"
                          value={draftPromo}
                          onChange={(e) => setDraftPromo(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor="draft-reg" className="text-xs">
                          Regulariza ≥
                        </Label>
                        <Input
                          id="draft-reg"
                          type="number"
                          min={1}
                          max={10}
                          step="0.5"
                          value={draftReg}
                          onChange={(e) => setDraftReg(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="ghost" onClick={() => setStep('list')}>
                    Atrás
                  </Button>
                  <Button type="submit" disabled={!draftName.trim()}>
                    {draftId == null ? 'Agregar materia' : 'Guardar cambios'}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
