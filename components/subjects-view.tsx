'use client'

import { useMemo, useState } from 'react'
import {
  ChevronDown,
  GraduationCap,
  Plus,
  SlidersHorizontal,
  Trash2,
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
import type { AcademicStatus, GradeEntry, Period, Subject, SubjectKind } from '@/lib/types'
import {
  currentPeriod,
  periodKey,
  periodLabel,
  subjectColorFor,
  subjectKindLabel,
} from '@/lib/types'
import {
  addSubjectToCareer,
  removeSubjectFromCareer,
  setGradeConfig,
  updateSubject,
  useCareer,
} from '@/lib/store'
import {
  effectiveStatus,
  formatAverage,
  gradeAverage,
  STATUS_META,
  STATUS_ORDER,
  suggestStatus,
} from '@/lib/academic'

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
}

function clampGrade(raw: string): number | null {
  const n = Number(raw)
  if (Number.isNaN(n)) return null
  return Math.max(1, Math.min(10, n))
}

export function SubjectsView() {
  const career = useCareer()
  const { subjects, gradeConfig } = career
  const [addOpen, setAddOpen] = useState(false)
  const [criteriaOpen, setCriteriaOpen] = useState(false)

  const current = currentPeriod(career)
  const currentKey = periodKey(current)

  // Agrupa materias por período; el actual primero, luego los demás descendentes.
  const groups = useMemo(() => {
    const map = new Map<string, { period: Period; items: Subject[] }>()
    for (const s of subjects) {
      const p = s.period ?? current
      const key = periodKey(p)
      const g = map.get(key)
      if (g) g.items.push(s)
      else map.set(key, { period: p, items: [s] })
    }
    return [...map.entries()].sort((a, b) => {
      if (a[0] === currentKey) return -1
      if (b[0] === currentKey) return 1
      return b[0].localeCompare(a[0])
    })
  }, [subjects, current, currentKey])

  if (subjects.length === 0) {
    return (
      <section className="glass-panel flex flex-col items-center gap-3 rounded-xl border p-8 text-center">
        <GraduationCap className="size-8 text-primary" aria-hidden="true" />
        <p className="text-sm font-semibold">Todavía no tenés materias</p>
        <p className="max-w-sm text-xs text-muted-foreground text-pretty">
          Configurá tu carrera y agregá materias para empezar a llevar el registro de notas y tu
          situación en cada una.
        </p>
      </section>
    )
  }

  return (
    <section aria-label="Materias y notas" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Materias</h2>
          <p className="text-xs text-muted-foreground text-pretty">
            Cargá tus notas y seguí tu situación: regular, libre o promoción.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCriteriaOpen(true)}>
            <SlidersHorizontal className="size-4" />
            Criterios
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" />
            Agregar materia
          </Button>
        </div>
      </div>

      {groups.map(([key, { period, items }]) => (
        <div key={key} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">{periodLabel(period)}</h3>
            {key === currentKey && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-primary">
                Actual
              </span>
            )}
            <span className="text-xs text-muted-foreground">
              ({items.length} {items.length === 1 ? 'materia' : 'materias'})
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((s) => (
              <SubjectCard key={s.id} subject={s} config={gradeConfig} />
            ))}
          </div>
        </div>
      ))}

      <AddSubjectDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultPeriod={current}
        totalYears={career.totalYears}
        nextColorIndex={subjects.length}
      />
      <CriteriaDialog
        open={criteriaOpen}
        onOpenChange={setCriteriaOpen}
        promocion={gradeConfig.promocion}
        regular={gradeConfig.regular}
      />
    </section>
  )
}

// ── Tarjeta de materia ───────────────────────────────────────────

function SubjectCard({
  subject,
  config,
}: {
  subject: Subject
  config: { promocion: number; regular: number }
}) {
  const [expanded, setExpanded] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newValue, setNewValue] = useState('')

  const grades = subject.grades ?? []
  const avg = gradeAverage(grades)
  const status = effectiveStatus(subject, config)
  const suggested = suggestStatus(subject, config)
  const meta = STATUS_META[status]

  const addGrade = () => {
    const value = clampGrade(newValue)
    if (value == null) return
    const entry: GradeEntry = {
      id: newId(),
      label: newLabel.trim() || `Nota ${grades.length + 1}`,
      value,
    }
    updateSubject(subject.id, { grades: [...grades, entry] })
    setNewLabel('')
    setNewValue('')
  }

  const updateGrade = (id: string, patch: Partial<GradeEntry>) => {
    updateSubject(subject.id, {
      grades: grades.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    })
  }

  const removeGrade = (id: string) => {
    updateSubject(subject.id, { grades: grades.filter((g) => g.id !== id) })
  }

  const setKind = (kind: SubjectKind) => updateSubject(subject.id, { kind })

  const setStatus = (value: string) => {
    updateSubject(subject.id, {
      statusOverride: value === 'auto' ? null : (value as AcademicStatus),
    })
  }

  const removeSubject = () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`¿Eliminar "${subject.name}"? Se perderán sus notas.`)
    ) {
      return
    }
    removeSubjectFromCareer(subject.id)
  }

  return (
    <div className="glass-panel flex flex-col rounded-xl border p-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex items-center gap-2 text-left"
      >
        <span
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: subject.color }}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{subject.name}</span>
          <span className="text-xs text-muted-foreground">
            {subjectKindLabel(subject.kind)} · {grades.length}{' '}
            {grades.length === 1 ? 'nota' : 'notas'}
            {avg != null && ` · promedio ${formatAverage(avg)}`}
          </span>
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${meta.badgeClass}`}
        >
          {meta.label}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="mt-3 flex flex-col gap-3 border-t pt-3">
          {/* Notas */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Notas</Label>
            {grades.length === 0 ? (
              <p className="text-xs text-muted-foreground text-pretty">
                Sin notas cargadas. Agregá parciales, TP o el final para calcular tu situación.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {grades.map((g) => (
                  <li key={g.id} className="flex items-center gap-2">
                    <Input
                      value={g.label}
                      onChange={(e) => updateGrade(g.id, { label: e.target.value })}
                      className="h-8 flex-1"
                      maxLength={40}
                      aria-label="Nombre de la nota"
                    />
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      step="0.5"
                      value={g.value}
                      onChange={(e) => {
                        const v = clampGrade(e.target.value)
                        if (v != null) updateGrade(g.id, { value: v })
                      }}
                      className="h-8 w-16 text-center"
                      aria-label={`Nota de ${g.label}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => removeGrade(g.id)}
                      aria-label={`Eliminar ${g.label}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-2">
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Ej: 1er parcial"
                className="h-8 flex-1"
                maxLength={40}
                aria-label="Nombre de la nueva nota"
              />
              <Input
                type="number"
                min={1}
                max={10}
                step="0.5"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                    e.preventDefault()
                    addGrade()
                  }
                }}
                placeholder="Nota"
                className="h-8 w-16 text-center"
                aria-label="Valor de la nueva nota"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8 shrink-0"
                onClick={addGrade}
                disabled={clampGrade(newValue) == null}
                aria-label="Agregar nota"
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          {/* Estado */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs" htmlFor={`status-${subject.id}`}>
              Situación
            </Label>
            <Select value={subject.statusOverride ?? 'auto'} onValueChange={(v) => setStatus(v ?? 'auto')}>
              <SelectTrigger id={`status-${subject.id}`} className="h-9 w-full">
                <SelectValue>
                  {(value) =>
                    value === 'auto'
                      ? `Automático — ${STATUS_META[suggested].label}`
                      : STATUS_META[value as AcademicStatus].label
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Automático — {STATUS_META[suggested].label}</SelectItem>
                {STATUS_ORDER.map((st) => (
                  <SelectItem key={st} value={st}>
                    <span className={`size-2 shrink-0 rounded-full ${STATUS_META[st].dotClass}`} />
                    {STATUS_META[st].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground text-pretty">{meta.description}</p>
          </div>

          {/* Tipo materia/taller + eliminar */}
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex gap-1 rounded-md bg-secondary/60 p-0.5"
              role="radiogroup"
              aria-label="Tipo de materia"
            >
              {(['materia', 'taller'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={(subject.kind ?? 'materia') === k}
                  onClick={() => setKind(k)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    (subject.kind ?? 'materia') === k
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground'
                  }`}
                >
                  {subjectKindLabel(k)}
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={removeSubject}
            >
              <Trash2 className="size-4" />
              Eliminar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Diálogo: agregar materia (permite períodos pasados) ──────────

function AddSubjectDialog({
  open,
  onOpenChange,
  defaultPeriod,
  totalYears,
  nextColorIndex,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPeriod: Period
  totalYears: number
  nextColorIndex: number
}) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<SubjectKind>('materia')
  const [year, setYear] = useState(String(defaultPeriod.year))
  const [semester, setSemester] = useState(String(defaultPeriod.semester))

  const reset = () => {
    setName('')
    setKind('materia')
    setYear(String(defaultPeriod.year))
    setSemester(String(defaultPeriod.semester))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    addSubjectToCareer({
      id: newId(),
      name: trimmed,
      color: subjectColorFor(nextColorIndex),
      kind,
      period: { year: Number(year) || defaultPeriod.year, semester: semester === '2' ? 2 : 1 },
      grades: [],
      statusOverride: null,
    })
    reset()
    onOpenChange(false)
  }

  const years = Array.from({ length: Math.max(1, totalYears) }, (_, i) => i + 1)

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset()
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Agregar materia</DialogTitle>
          <DialogDescription>
            Podés cargar materias de cuatrimestres anteriores para registrar sus notas.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-subject-name">Nombre</Label>
            <Input
              id="new-subject-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Álgebra"
              maxLength={60}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Tipo</Label>
            <div
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-label="Materia o taller"
            >
              {(['materia', 'taller'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={kind === k}
                  onClick={() => setKind(k)}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    kind === k
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-input text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {subjectKindLabel(k)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-subject-year">Año</Label>
              <Select value={year} onValueChange={(v) => setYear(v ?? '1')}>
                <SelectTrigger id="new-subject-year" className="w-full">
                  <SelectValue>{(value) => `Año ${value}`}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      Año {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-subject-sem">Cuatrimestre</Label>
              <Select value={semester} onValueChange={(v) => setSemester(v ?? '1')}>
                <SelectTrigger id="new-subject-sem" className="w-full">
                  <SelectValue>{(value) => (value === '2' ? '2°' : '1°')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1°</SelectItem>
                  <SelectItem value="2">2°</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Agregar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Diálogo: criterios de aprobación ─────────────────────────────

function CriteriaDialog({
  open,
  onOpenChange,
  promocion,
  regular,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  promocion: number
  regular: number
}) {
  const [promo, setPromo] = useState(String(promocion))
  const [reg, setReg] = useState(String(regular))

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const p = Math.max(1, Math.min(10, Number(promo) || 7))
    const r = Math.max(1, Math.min(p, Number(reg) || 4))
    setGradeConfig({ promocion: p, regular: r })
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setPromo(String(promocion))
          setReg(String(regular))
        }
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Criterios de aprobación</DialogTitle>
          <DialogDescription>
            Definí los promedios con los que la app sugiere tu situación. Podés ajustarlos a tu
            institución.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="crit-promo">Promociona con promedio ≥</Label>
            <Input
              id="crit-promo"
              type="number"
              min={1}
              max={10}
              step="0.5"
              value={promo}
              onChange={(e) => setPromo(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="crit-reg">Regulariza con promedio ≥</Label>
            <Input
              id="crit-reg"
              type="number"
              min={1}
              max={10}
              step="0.5"
              value={reg}
              onChange={(e) => setReg(e.target.value)}
            />
            <p className="text-xs text-muted-foreground text-pretty">
              Por debajo de este promedio, la materia se sugiere como libre.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
