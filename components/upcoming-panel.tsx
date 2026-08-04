'use client'

import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, History, Timer, XCircle } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Deadline, SubjectId } from '@/lib/types'
import { useCareer } from '@/lib/store'
import { monthKey, monthKeyLabel, semesterRange } from '@/lib/date-utils'
import { DeadlineItem } from './deadline-item'

interface UpcomingPanelProps {
  deadlines: Deadline[]
  onLoadResult: (deadline: Deadline) => void
  onEdit: (deadline: Deadline) => void
}

type ResultFilter = 'todos' | 'aprobados' | 'reprobados'
type PeriodFilter = 'actual' | 'anterior' | 'todo'

export function UpcomingPanel({ deadlines, onLoadResult, onEdit }: UpcomingPanelProps) {
  const { subjects } = useCareer()
  const [tab, setTab] = useState<'proximos' | 'historial'>('proximos')

  // Filtros propios del Historial (Addendum 5)
  const [histSubject, setHistSubject] = useState<SubjectId | null>(null)
  const [histResult, setHistResult] = useState<ResultFilter>('todos')
  const [histPeriod, setHistPeriod] = useState<PeriodFilter>('actual')
  // Grupos expandidos manualmente (por defecto solo el más reciente)
  const [toggled, setToggled] = useState<Record<string, boolean>>({})

  const pending = useMemo(
    () =>
      deadlines
        .filter((d) => d.status === 'pendiente')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [deadlines],
  )

  const completed = useMemo(
    () =>
      deadlines
        .filter((d) => d.status === 'cumplido')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [deadlines],
  )

  const filteredHistory = useMemo(() => {
    let list = completed
    if (histSubject) list = list.filter((d) => d.subjectId === histSubject)
    if (histResult === 'aprobados') list = list.filter((d) => d.result === 'aprobado')
    else if (histResult === 'reprobados') list = list.filter((d) => d.result === 'reprobado')
    if (histPeriod !== 'todo') {
      const { start, end } = semesterRange(histPeriod === 'actual' ? 0 : -1)
      list = list.filter((d) => d.date >= start && d.date <= end)
    }
    return list
  }, [completed, histSubject, histResult, histPeriod])

  const summary = useMemo(() => {
    let approved = 0
    let failed = 0
    let waiting = 0
    for (const d of filteredHistory) {
      if (d.result === 'aprobado') approved++
      else if (d.result === 'reprobado') failed++
      else waiting++
    }
    return { approved, failed, waiting }
  }, [filteredHistory])

  // Agrupación colapsable por mes, más reciente primero (Addendum 5)
  const groups = useMemo(() => {
    const map = new Map<string, Deadline[]>()
    for (const d of filteredHistory) {
      const key = monthKey(d.date)
      const list = map.get(key)
      if (list) list.push(d)
      else map.set(key, [d])
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredHistory])

  const isExpanded = (key: string, index: number) => toggled[key] ?? index === 0

  const histSelectClass = 'h-8 min-w-0 flex-1 text-xs'

  return (
    <section aria-label="Próximos vencimientos" className="glass-panel flex flex-col rounded-xl border p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary/60 p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'proximos'}
          onClick={() => setTab('proximos')}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
            tab === 'proximos' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          }`}
        >
          <Timer className="size-4" />
          Próximos ({pending.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'historial'}
          onClick={() => setTab('historial')}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
            tab === 'historial' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          }`}
        >
          <History className="size-4" />
          Historial ({completed.length})
        </button>
      </div>

      {tab === 'proximos' ? (
        pending.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground text-pretty">
            No hay plazos pendientes. Cargá tu primer plazo con el botón Nuevo plazo.
          </p>
        ) : (
          <ul className="mt-3 flex max-h-[32rem] flex-col gap-2 overflow-y-auto pr-0.5">
            {pending.map((d) => (
              <DeadlineItem key={d.id} deadline={d} onLoadResult={onLoadResult} onEdit={onEdit} />
            ))}
          </ul>
        )
      ) : (
        <div className="mt-3 flex min-h-0 flex-col gap-2.5">
          {/* Filtros del historial */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Select
              value={histSubject ?? 'todas'}
              onValueChange={(v) => setHistSubject(v === 'todas' || v == null ? null : v)}
            >
              <SelectTrigger className={histSelectClass} aria-label="Filtrar historial por materia">
                <SelectValue>
                  {() => {
                    const s = subjects.find((x) => x.id === histSubject)
                    return s ? (
                      <>
                        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="truncate">{s.name}</span>
                      </>
                    ) : (
                      'Todas las materias'
                    )
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas las materias</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={histResult} onValueChange={(v) => setHistResult((v as ResultFilter) ?? 'todos')}>
              <SelectTrigger className={histSelectClass} aria-label="Filtrar historial por resultado">
                <SelectValue>
                  {() =>
                    histResult === 'aprobados' ? 'Aprobados' : histResult === 'reprobados' ? 'Reprobados' : 'Todos'
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="aprobados">Aprobados</SelectItem>
                <SelectItem value="reprobados">Reprobados</SelectItem>
              </SelectContent>
            </Select>
            <Select value={histPeriod} onValueChange={(v) => setHistPeriod((v as PeriodFilter) ?? 'actual')}>
              <SelectTrigger className={histSelectClass} aria-label="Filtrar historial por período">
                <SelectValue>
                  {() =>
                    histPeriod === 'anterior'
                      ? 'Cuatrimestre anterior'
                      : histPeriod === 'todo'
                        ? 'Todo el historial'
                        : 'Cuatrimestre actual'
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="actual">Cuatrimestre actual</SelectItem>
                <SelectItem value="anterior">Cuatrimestre anterior</SelectItem>
                <SelectItem value="todo">Todo el historial</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Resumen rápido */}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
            <span className="inline-flex items-center gap-1 text-success">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              {summary.approved} {summary.approved === 1 ? 'aprobado' : 'aprobados'}
            </span>
            <span className="inline-flex items-center gap-1 text-danger">
              <XCircle className="size-3.5" aria-hidden="true" />
              {summary.failed} {summary.failed === 1 ? 'reprobado' : 'reprobados'}
            </span>
            {summary.waiting > 0 && (
              <span className="text-info">{summary.waiting} esperando resultado</span>
            )}
          </p>

          {groups.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground text-pretty">
              {completed.length === 0
                ? 'Todavía no marcaste ningún plazo como cumplido.'
                : 'Sin resultados con estos filtros.'}
            </p>
          ) : (
            <div className="flex max-h-[28rem] flex-col gap-1.5 overflow-y-auto pr-0.5">
              {groups.map(([key, items], index) => {
                const expanded = isExpanded(key, index)
                return (
                  <div key={key} className="rounded-lg border">
                    <button
                      type="button"
                      onClick={() => setToggled((prev) => ({ ...prev, [key]: !expanded }))}
                      aria-expanded={expanded}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-secondary/50"
                    >
                      <span>
                        {monthKeyLabel(key)}
                        <span className="ml-1.5 font-normal text-muted-foreground">
                          ({items.length})
                        </span>
                      </span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-muted-foreground transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {expanded && (
                      <ul className="flex flex-col gap-2 px-2 pb-2">
                        {items.map((d) => (
                          <DeadlineItem key={d.id} deadline={d} onLoadResult={onLoadResult} onEdit={onEdit} />
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
