'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, CalendarDays, Clock, Hourglass, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Deadline } from '@/lib/types'
import { getTypeLabel, subjectShort } from '@/lib/types'
import { getSubject, useCareer } from '@/lib/store'
import { buildMonthGrid, monthLabel, MONTH_NAMES_SHORT, toISODate, todayISO, WEEKDAY_HEADERS } from '@/lib/date-utils'
import { buildHeatMap, heatLevel, HEAT_COLORS, HEAT_LEGEND } from '@/lib/heat'

/** Ícono de estado fijo y siempre visible en cada chip de evento (Addendum 5). */
function StatusIcon({ deadline }: { deadline: Deadline }) {
  if (deadline.status === 'pendiente') {
    return <Clock className="size-2.5 shrink-0" aria-label="Pendiente" />
  }
  if (deadline.result == null) {
    return <Hourglass className="size-2.5 shrink-0" aria-label="Esperando resultado" />
  }
  if (deadline.result === 'aprobado') {
    return (
      <span className="flex size-3 shrink-0 items-center justify-center rounded-full bg-background/85">
        <Check className="size-2.5 text-success" strokeWidth={3.5} aria-label="Aprobado" />
      </span>
    )
  }
  return (
    <span className="flex size-3 shrink-0 items-center justify-center rounded-full bg-background/85">
      <X className="size-2.5 text-danger" strokeWidth={3.5} aria-label="Reprobado" />
    </span>
  )
}

function statusText(d: Deadline): string {
  if (d.status === 'pendiente') return 'Pendiente'
  if (d.result == null) return 'Esperando resultado'
  return d.result === 'aprobado' ? 'Aprobado' : 'Reprobado'
}

interface CalendarViewProps {
  deadlines: Deadline[]
  month: Date
  onMonthChange: (next: Date) => void
  onDayClick: (isoDate: string) => void
}

export function CalendarView({ deadlines, month, onMonthChange, onDayClick }: CalendarViewProps) {
  const today = todayISO()
  const { totalYears } = useCareer()

  // Selector rápido de mes/año (Addendum 6, punto 4)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerYear, setPickerYear] = useState(month.getFullYear())

  // El rango de años cubre al menos la duración total de la carrera,
  // centrado alrededor del año actual, e incluye siempre el año visible.
  const yearSpan = Math.max(totalYears, 3)
  const nowYear = new Date().getFullYear()
  const minYear = Math.min(nowYear - yearSpan, month.getFullYear() - 1)
  const maxYear = Math.max(nowYear + yearSpan, month.getFullYear() + 1)

  const openPicker = (open: boolean) => {
    if (open) setPickerYear(month.getFullYear())
    setPickerOpen(open)
  }

  const jumpTo = (year: number, monthIndex: number) => {
    onMonthChange(new Date(year, monthIndex, 1))
    setPickerOpen(false)
  }

  const byDate = useMemo(() => {
    const map = new Map<string, Deadline[]>()
    for (const d of deadlines) {
      const list = map.get(d.date)
      if (list) list.push(d)
      else map.set(d.date, [d])
    }
    return map
  }, [deadlines])

  const heat = useMemo(() => buildHeatMap(deadlines), [deadlines])

  const weeks = useMemo(
    () => buildMonthGrid(month.getFullYear(), month.getMonth()),
    [month],
  )

  const goMonth = (delta: number) => {
    onMonthChange(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  }

  return (
    <section aria-label="Calendario mensual" className="glass-panel rounded-xl border p-3 sm:p-4">
      <header className="flex items-center justify-between gap-2 pb-3">
        <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
          <CalendarDays className="size-5 text-primary" aria-hidden="true" />
          <Popover open={pickerOpen} onOpenChange={openPicker}>
            <PopoverTrigger
              className="flex items-center gap-1 rounded-md px-1 py-0.5 transition-colors hover:bg-secondary/60"
              aria-label={`Elegir mes y año, actualmente ${monthLabel(month)}`}
            >
              {monthLabel(month)}
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-3">
              <div className="flex items-center justify-between pb-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setPickerYear((y) => Math.max(minYear, y - 1))}
                  disabled={pickerYear <= minYear}
                  aria-label="Año anterior"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="font-mono text-sm font-semibold">{pickerYear}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setPickerYear((y) => Math.min(maxYear, y + 1))}
                  disabled={pickerYear >= maxYear}
                  aria-label="Año siguiente"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-1" role="listbox" aria-label={`Meses de ${pickerYear}`}>
                {MONTH_NAMES_SHORT.map((name, i) => {
                  const isCurrent = pickerYear === month.getFullYear() && i === month.getMonth()
                  const isNow = pickerYear === new Date().getFullYear() && i === new Date().getMonth()
                  return (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => jumpTo(pickerYear, i)}
                      className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                        isCurrent
                          ? 'bg-primary text-primary-foreground'
                          : isNow
                            ? 'bg-secondary text-foreground ring-1 ring-primary/50 hover:bg-accent'
                            : 'text-foreground hover:bg-accent'
                      }`}
                    >
                      {name}
                    </button>
                  )
                })}
              </div>
            </PopoverContent>
          </Popover>
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onMonthChange(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
          >
            Hoy
          </Button>
          <Button variant="ghost" size="icon" onClick={() => goMonth(-1)} aria-label="Mes anterior">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => goMonth(1)} aria-label="Mes siguiente">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_HEADERS.map((day) => (
          <div key={day} className="pb-1 text-center text-xs font-medium text-muted-foreground">
            {day}
          </div>
        ))}
        {weeks.flat().map((date) => {
          const iso = toISODate(date)
          const inMonth = date.getMonth() === month.getMonth()
          const dayDeadlines = byDate.get(iso) ?? []
          const level = heatLevel(heat.get(iso) ?? 0)
          const isToday = iso === today
          const visible = dayDeadlines.slice(0, 3)
          const overflow = dayDeadlines.length - visible.length

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onDayClick(iso)}
              style={{ backgroundColor: level > 0 ? HEAT_COLORS[level] : undefined }}
              className={`flex min-h-16 flex-col items-stretch gap-0.5 rounded-md border p-1 text-left transition-colors hover:border-primary/60 sm:min-h-24 sm:p-1.5 ${
                inMonth ? '' : 'opacity-40'
              } ${isToday ? 'border-primary ring-1 ring-primary' : 'border-transparent'} ${
                level === 0 ? 'bg-secondary/40' : ''
              }`}
              aria-label={`${date.getDate()}, ${dayDeadlines.length} plazos`}
            >
              <span
                className={`text-xs font-medium ${
                  isToday
                    ? 'flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {date.getDate()}
              </span>
              <span className="flex flex-wrap gap-0.5 sm:hidden">
                {visible.map((d) => (
                  <span
                    key={d.id}
                    className={`size-1.5 rounded-full ${d.result != null ? 'opacity-40' : ''}`}
                    style={{ backgroundColor: getSubject(d.subjectId).color }}
                  />
                ))}
                {overflow > 0 && <span className="text-[9px] leading-none text-muted-foreground">+{overflow}</span>}
              </span>
              <span className="hidden flex-col gap-0.5 sm:flex">
                {visible.map((d) => {
                  const subject = getSubject(d.subjectId)
                  const short = subjectShort(subject.name)
                  const label =
                    d.mode === 'grupal'
                      ? `${short} · Grupal · ${d.assignedPart || d.title || getTypeLabel(d.type)}`
                      : `${short} · ${d.title || getTypeLabel(d.type)}`
                  const isLinked = d.linkedToId != null
                  // Los plazos con resultado registrado "retroceden" visualmente
                  const hasResult = d.result != null
                  return (
                    <span
                      key={d.id}
                      className={`flex items-center gap-1 rounded px-1 py-px text-[10px] font-medium leading-4 text-on-accent ${
                        hasResult ? 'opacity-55' : ''
                      }`}
                      style={{ backgroundColor: subject.color }}
                      title={`${statusText(d)} — ${subject.name} — ${getTypeLabel(d.type)}${d.title ? `: ${d.title}` : ''}${
                        d.mode === 'grupal' ? ` · Grupal${d.assignedPart ? ` · ${d.assignedPart}` : ''}` : ''
                      }${isLinked ? ' · Vinculado' : ''}`}
                    >
                      <StatusIcon deadline={d} />
                      <span className="truncate">
                        {isLinked ? '↩ ' : ''}
                        {label}
                      </span>
                    </span>
                  )
                })}
                {overflow > 0 && (
                  <span className="text-[10px] leading-4 text-muted-foreground">+{overflow} más</span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <footer className="flex items-center justify-end gap-1.5 pt-3">
        <span className="text-xs text-muted-foreground">Carga: menos</span>
        {HEAT_LEGEND.map((color) => (
          <span key={color} className="size-3 rounded-sm" style={{ backgroundColor: color }} />
        ))}
        <span className="text-xs text-muted-foreground">más</span>
      </footer>
    </section>
  )
}
