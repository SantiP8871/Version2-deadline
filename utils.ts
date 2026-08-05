'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Plus,
  SlidersHorizontal,
  Target,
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
import type {
  AcademicStatus,
  Deadline,
  GradeConfig,
  GradeEntry,
  Period,
  Subject,
  SubjectKind,
} from '@/lib/types'
import {
  currentPeriod,
  deadlineName,
  formatSchedule,
  getModalityLabel,
  getTypeLabel,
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
  useDeadlines,
} from '@/lib/store'
import {
  combinedGrades,
  deadlineGradeEntries,
  effectiveStatus,
  formatAverage,
  gradeAverage,
  isAtRisk,
  isBlockedFromPromotion,
  MAX_GRADE,
  type Projection,
  projectNeeded,
  STATUS_META,
  STATUS_ORDER,
  suggestStatus,
} from '@/lib/academic'
import { countdownLabel, daysUntil, formatShortDate } from '@/lib/date-utils'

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
  const deadlines = useDeadlines()
  const { subjects, gradeConfig } = career
  const [addOpen, setAddOpen] = useState(false)
  const [criteriaOpen, setCriteriaOpen] = useState(false)

  const current = currentPeriod(career)
  const currentKey = periodKey(current)

  // Plazos agrupados por materia (para mostrarlos dentro de cada tarjeta).
  const deadlinesBySubject = useMemo(() => {
    const map = new Map<string, Deadline[]>()
    for (const d of deadlines) {
      const arr = map.get(d.subjectId)
      if (arr) arr.push(d)
      else map.set(d.subjectId, [d])
    }
    return map
  }, [deadlines])

  // Cuántos plazos pendientes ya vencidos arrastra cada materia.
  const overdueBySubject = useMemo(() => {
    const map = new Map<string, number>()
    for (const d of deadlines) {
      if (d.status === 'pendiente' && daysUntil(d.date) < 0) {
        map.set(d.subjectId, (map.get(d.subjectId) ?? 0) + 1)
      }
    }
    return map
  }, [deadlines])

  // Resumen de cursada: promedio general y conteo por situación / riesgo.
  const summary = useMemo(() => {
    const counts = { promocion: 0, regular: 0, libre: 0, aprobada: 0, enCurso: 0, atRisk: 0 }
    for (const s of subjects) {
      const subjectDeadlines = deadlinesBySubject.get(s.id) ?? []
      const avg = gradeAverage(combinedGrades(s, subjectDeadlines))
      const blocked = isBlockedFromPromotion(subjectDeadlines)
      const status = effectiveStatus(s, avg, s.gradeConfig ?? gradeConfig, blocked)
      const overdue = overdueBySubject.get(s.id) ?? 0
      if (status === 'promocion') counts.promocion++
      else if (status === 'regular') counts.regular++
      else if (status === 'libre') counts.libre++
      else if (status === 'aprobada') counts.aprobada++
      else counts.enCurso++
      if (isAtRisk(status, overdue)) counts.atRisk++
    }
    return { ...counts, total: subjects.length }
  }, [subjects, gradeConfig, overdueBySubject, deadlinesBySubject])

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

      <CursadaSummary summary={summary} />

      {groups.map(([key, { period, items }]) => (
        <div key={key} className="flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b pb-1.5">
            {key === currentKey && (
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            )}
            <h3 className="text-sm font-semibold">{periodLabel(period)}</h3>
            {key === currentKey && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-primary">
                Actual
              </span>
            )}
            <span className="ml-auto text-xs text-muted-foreground">
              {items.length} {items.length === 1 ? 'materia' : 'materias'}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((s) => (
              <SubjectCard
                key={s.id}
                subject={s}
                defaultConfig={gradeConfig}
                deadlines={deadlinesBySubject.get(s.id) ?? []}
                overduePending={overdueBySubject.get(s.id) ?? 0}
              />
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
        defaultConfig={gradeConfig}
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

// ── Resumen de cursada ───────────────────────────────────────────

interface Summary {
  total: number
  promocion: number
  regular: number
  libre: number
  aprobada: number
  enCurso: number
  atRisk: number
}

function CursadaSummary({ summary }: { summary: Summary }) {
  if (summary.total === 0) return null

  // Solo muestro los estados que tienen al menos una materia, para que se lea claro.
  const tiles: { label: string; value: number; className: string }[] = [
    {
      label: 'Promocionás',
      value: summary.promocion,
      className: 'bg-success/12 text-success border-success/25',
    },
    {
      label: 'Regularizás',
      value: summary.regular,
      className: 'bg-info/12 text-info border-info/25',
    },
    {
      label: 'Aprobadas',
      value: summary.aprobada,
      className: 'bg-success/12 text-success border-success/25',
    },
    {
      label: 'En curso',
      value: summary.enCurso,
      className: 'bg-secondary/60 text-muted-foreground border-border',
    },
    {
      label: 'Libres',
      value: summary.libre,
      className: 'bg-danger/12 text-danger border-danger/25',
    },
  ].filter((t) => t.value > 0)

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((t) => (
          <div
            key={t.label}
            className={`flex flex-col gap-0.5 rounded-xl border px-3 py-2.5 ${t.className}`}
          >
            <span className="text-2xl font-bold leading-none tabular-nums">{t.value}</span>
            <span className="text-xs font-medium">{t.label}</span>
          </div>
        ))}
      </div>

      {summary.atRisk > 0 && (
        <div className="flex items-center gap-1.5 rounded-lg bg-danger/10 px-2.5 py-2 text-danger">
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-pretty">
            {summary.atRisk} {summary.atRisk === 1 ? 'materia necesita atención' : 'materias necesitan atención'}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Línea de proyección "¿cuánto necesito?" ──────────────────────

function ProjectionLine({
  label,
  target,
  projection,
}: {
  label: string
  target: number
  projection: Projection | null
}) {
  if (!projection) return null
  const round1 = (v: number) => Math.round(v * 10) / 10

  let marker: string
  let text: string
  let className: string
  if (projection.alreadyMet) {
    marker = '✓'
    text = `Ya asegurás ${label} (objetivo ≥${target})`
    className = 'text-success'
  } else if (projection.impossible) {
    marker = '✕'
    text = `No llegás a ${label}: necesitarías más de ${MAX_GRADE}`
    className = 'text-danger'
  } else {
    marker = String(round1(projection.requiredAvg))
    text = `de promedio en las que faltan para ${label} (≥${target})`
    className = 'text-foreground'
  }

  return (
    <p className={`text-xs text-pretty ${className}`}>
      <span className="mr-1 font-semibold tabular-nums">{marker}</span>
      {text}
    </p>
  )
}

// ── Tarjeta de materia ───────────────────────────────────────────

function SubjectCard({
  subject,
  defaultConfig,
  deadlines,
  overduePending,
}: {
  subject: Subject
  defaultConfig: GradeConfig
  deadlines: Deadline[]
  overduePending: number
}) {
  const [expanded, setExpanded] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newValue, setNewValue] = useState('')
  const [remaining, setRemaining] = useState(1)

  // Criterio propio de la materia, si lo definió; si no, el de la carrera.
  const config = subject.gradeConfig ?? defaultConfig
  const hasOwnConfig = subject.gradeConfig != null

  // Notas manuales (editables acá) vs. notas combinadas con las de plazos
  // cumplidos que "cuentan para el promedio" (Addendum 6) — estas últimas
  // solo se editan desde el plazo (Registrar resultado), acá son de lectura.
  const grades = subject.grades ?? []
  const fromDeadlines = deadlineGradeEntries(deadlines)
  const allGrades = [...grades, ...fromDeadlines]
  const avg = gradeAverage(allGrades)
  const blocked = isBlockedFromPromotion(deadlines)
  const status = effectiveStatus(subject, avg, config, blocked)
  const suggested = suggestStatus(avg, config, blocked)
  const meta = STATUS_META[status]
  const atRisk = isAtRisk(status, overduePending)

  // ¿Qué promedio necesitás en las notas que faltan para promocionar / regularizar?
  const promoProj = projectNeeded(allGrades, remaining, config.promocion)
  const regProj = projectNeeded(allGrades, remaining, config.regular)

  // Plazos de la materia: pendientes (por fecha ascendente) y cumplidos.
  const pending = deadlines
    .filter((d) => d.status === 'pendiente')
    .sort((a, b) => a.date.localeCompare(b.date))
  const done = deadlines
    .filter((d) => d.status === 'cumplido')
    .sort((a, b) => b.date.localeCompare(a.date))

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
  const setProfessor = (professor: string) => updateSubject(subject.id, { professor })
  const setOwnConfig = (patch: Partial<GradeConfig>) =>
    updateSubject(subject.id, { gradeConfig: { ...config, ...patch } })
  const resetToDefaultConfig = () => updateSubject(subject.id, { gradeConfig: null })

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
    <div
      className={`glass-panel flex flex-col rounded-xl border p-3 ${
        atRisk ? 'border-danger/40 ring-1 ring-danger/20' : ''
      }`}
    >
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
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold">{subject.name}</span>
            {atRisk && (
              <AlertTriangle
                className="size-3.5 shrink-0 text-danger"
                aria-label="En riesgo"
              />
            )}
          </span>
          <span className="text-xs text-muted-foreground">
            {subjectKindLabel(subject.kind)}
            {subject.professor && ` · Prof. ${subject.professor}`} · {allGrades.length}{' '}
            {allGrades.length === 1 ? 'nota' : 'notas'}
            {avg != null && ` · promedio ${formatAverage(avg)}`}
            {subject.schedule && <> · {formatSchedule(subject.schedule)}</>}
          </span>
        </span>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${meta.badgeClass}`}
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
          {/* Motivo del riesgo */}
          {atRisk && (
            <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-2.5 text-danger">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="text-xs font-medium text-pretty">
                {status === 'libre'
                  ? 'El promedio actual no alcanza la regularidad.'
                  : `Tenés ${overduePending} ${
                      overduePending === 1 ? 'entrega vencida' : 'entregas vencidas'
                    } sin cumplir.`}
              </p>
            </div>
          )}

          {/* Bloqueo por plazo obligatorio reprobado (Addendum 6) */}
          {blocked && (
            <div className="flex items-start gap-2 rounded-lg bg-warning/10 p-2.5 text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="text-xs font-medium text-pretty">
                No promocionás aunque el promedio alcance: tenés un plazo marcado &quot;obligatorio
                aprobar&quot; que está reprobado.
              </p>
            </div>
          )}

          {/* Profesor/a */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`professor-${subject.id}`} className="text-xs">
              Profesor/a <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id={`professor-${subject.id}`}
              value={subject.professor ?? ''}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="Ej: María Gómez"
              maxLength={60}
              className="h-8"
            />
          </div>

          {/* Condiciones de promoción propias de la materia */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Condiciones de promoción</Label>
              {hasOwnConfig && (
                <button
                  type="button"
                  onClick={resetToDefaultConfig}
                  className="text-[0.7rem] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  Usar el de la carrera
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`crit-promo-${subject.id}`} className="text-[0.7rem] text-muted-foreground">
                  Promociona ≥
                </Label>
                <Input
                  id={`crit-promo-${subject.id}`}
                  type="number"
                  min={1}
                  max={10}
                  step="0.5"
                  value={config.promocion}
                  onChange={(e) => {
                    const v = clampGrade(e.target.value)
                    if (v != null) setOwnConfig({ promocion: v })
                  }}
                  className="h-8"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`crit-reg-${subject.id}`} className="text-[0.7rem] text-muted-foreground">
                  Regulariza ≥
                </Label>
                <Input
                  id={`crit-reg-${subject.id}`}
                  type="number"
                  min={1}
                  max={10}
                  step="0.5"
                  value={config.regular}
                  onChange={(e) => {
                    const v = clampGrade(e.target.value)
                    if (v != null) setOwnConfig({ regular: v })
                  }}
                  className="h-8"
                />
              </div>
            </div>
            {!hasOwnConfig && (
              <p className="text-[0.7rem] text-muted-foreground text-pretty">
                Usando el criterio general de la carrera — si lo cambiás acá, aplica solo a esta
                materia.
              </p>
            )}
          </div>

          {/* Plazos vinculados a la materia */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Plazos</Label>
            {deadlines.length === 0 ? (
              <p className="text-xs text-muted-foreground text-pretty">
                Sin plazos cargados. Los TP y exámenes que agregues a esta materia aparecen acá.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {pending.map((d) => {
                  const overdue = daysUntil(d.date) < 0
                  return (
                    <li
                      key={d.id}
                      className="flex items-center gap-2 rounded-md bg-secondary/40 px-2 py-1.5"
                    >
                      <CalendarClock
                        className={`size-3.5 shrink-0 ${overdue ? 'text-overdue' : 'text-muted-foreground'}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {deadlineName(d)}
                      </span>
                      <span className="shrink-0 text-[0.7rem] text-muted-foreground">
                        {getTypeLabel(d.type)}
                        {getModalityLabel(d.modality) ? ` · ${getModalityLabel(d.modality)}` : ''}
                      </span>
                      <span
                        className={`shrink-0 text-[0.7rem] font-semibold tabular-nums ${
                          overdue ? 'text-overdue' : 'text-muted-foreground'
                        }`}
                      >
                        {countdownLabel(d.date)}
                      </span>
                    </li>
                  )
                })}
                {done.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 opacity-70"
                  >
                    <CheckCircle2
                      className={`size-3.5 shrink-0 ${
                        d.result === 'reprobado' ? 'text-danger' : 'text-success'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium line-through">
                      {deadlineName(d)}
                    </span>
                    <span className="shrink-0 text-[0.7rem] text-muted-foreground tabular-nums">
                      {formatShortDate(d.date)}
                    </span>
                    {d.grade != null && (
                      <span className="shrink-0 text-[0.7rem] font-semibold tabular-nums">
                        {d.grade}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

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

          {/* ¿Cuánto necesito? — proyección de notas */}
          {status !== 'aprobada' && (
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Target className="size-3.5 text-primary" aria-hidden="true" />
                  ¿Cuánto necesito?
                </span>
                <span className="flex items-center gap-1.5">
                  <label
                    htmlFor={`remaining-${subject.id}`}
                    className="text-xs text-muted-foreground"
                  >
                    Notas que faltan
                  </label>
                  <Input
                    id={`remaining-${subject.id}`}
                    type="number"
                    min={1}
                    max={20}
                    value={remaining}
                    onChange={(e) => {
                      const n = Math.round(Number(e.target.value))
                      setRemaining(Number.isFinite(n) && n >= 1 ? Math.min(n, 20) : 1)
                    }}
                    className="h-8 w-14 text-center"
                    aria-label="Cantidad de notas que faltan"
                  />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <ProjectionLine
                  label="promocionar"
                  target={config.promocion}
                  projection={promoProj}
                />
                {!promoProj?.alreadyMet && (
                  <ProjectionLine
                    label="regularizar"
                    target={config.regular}
                    projection={regProj}
                  />
                )}
              </div>
            </div>
          )}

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
  defaultConfig,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPeriod: Period
  totalYears: number
  nextColorIndex: number
  defaultConfig: GradeConfig
}) {
  const [name, setName] = useState('')
  const [professor, setProfessor] = useState('')
  const [kind, setKind] = useState<SubjectKind>('materia')
  const [year, setYear] = useState(String(defaultPeriod.year))
  const [semester, setSemester] = useState(String(defaultPeriod.semester))
  const [promo, setPromo] = useState(String(defaultConfig.promocion))
  const [reg, setReg] = useState(String(defaultConfig.regular))

  const reset = () => {
    setName('')
    setProfessor('')
    setKind('materia')
    setPromo(String(defaultConfig.promocion))
    setReg(String(defaultConfig.regular))
    setYear(String(defaultPeriod.year))
    setSemester(String(defaultPeriod.semester))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const p = Math.max(1, Math.min(10, Number(promo) || defaultConfig.promocion))
    const r = Math.max(1, Math.min(p, Number(reg) || defaultConfig.regular))
    const usesDefault = p === defaultConfig.promocion && r === defaultConfig.regular
    addSubjectToCareer({
      id: newId(),
      name: trimmed,
      professor: professor.trim() || undefined,
      color: subjectColorFor(nextColorIndex),
      kind,
      period: { year: Number(year) || defaultPeriod.year, semester: semester === '2' ? 2 : 1 },
      grades: [],
      statusOverride: null,
      gradeConfig: usesDefault ? null : { promocion: p, regular: r },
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
            <Label htmlFor="new-subject-professor">
              Profesor/a <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="new-subject-professor"
              value={professor}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="Ej: María Gómez"
              maxLength={60}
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

          <div className="flex flex-col gap-2">
            <Label>
              Condiciones de promoción{' '}
              <span className="text-muted-foreground">(opcional, ya viene con el de la carrera)</span>
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="new-subject-promo" className="text-xs text-muted-foreground">
                  Promociona ≥
                </Label>
                <Input
                  id="new-subject-promo"
                  type="number"
                  min={1}
                  max={10}
                  step="0.5"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="new-subject-reg" className="text-xs text-muted-foreground">
                  Regulariza ≥
                </Label>
                <Input
                  id="new-subject-reg"
                  type="number"
                  min={1}
                  max={10}
                  step="0.5"
                  value={reg}
                  onChange={(e) => setReg(e.target.value)}
                />
              </div>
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

export function CriteriaDialog({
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
