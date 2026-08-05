'use client'

import { useMemo } from 'react'
import { AlertOctagon, AlertTriangle, CalendarClock, ListTodo } from 'lucide-react'
import type { Deadline } from '@/lib/types'
import { daysUntil } from '@/lib/date-utils'

interface StatsBarProps {
  deadlines: Deadline[]
}

export function StatsBar({ deadlines }: StatsBarProps) {
  const stats = useMemo(() => {
    const pending = deadlines.filter((d) => d.status === 'pendiente')
    const thisWeek = pending.filter((d) => {
      const days = daysUntil(d.date)
      return days >= 0 && days <= 7
    })
    const critical = pending.filter((d) => d.importance === 'critico')
    const overdue = pending.filter((d) => daysUntil(d.date) < 0)
    return {
      pending: pending.length,
      thisWeek: thisWeek.length,
      critical: critical.length,
      overdue: overdue.length,
    }
  }, [deadlines])

  const items = [
    {
      label: 'Pendientes',
      value: stats.pending,
      icon: ListTodo,
      color: 'text-foreground',
      chip: 'bg-secondary text-foreground',
    },
    {
      label: 'Próximos 7 días',
      value: stats.thisWeek,
      icon: CalendarClock,
      color: 'text-warning',
      chip: 'bg-warning/15 text-warning',
    },
    {
      label: 'Críticos',
      value: stats.critical,
      icon: AlertTriangle,
      color: 'text-danger',
      chip: 'bg-danger/15 text-danger',
    },
    {
      label: 'Vencidos',
      value: stats.overdue,
      icon: AlertOctagon,
      color: 'text-overdue',
      chip: 'bg-overdue/15 text-overdue',
    },
  ]

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="glass-panel flex items-center gap-3 rounded-xl border px-3.5 py-3"
        >
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.chip}`}
          >
            <item.icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dd className={`font-mono text-2xl font-bold leading-none ${item.color}`}>
              {item.value}
            </dd>
            <dt className="mt-1 truncate text-xs text-muted-foreground">{item.label}</dt>
          </div>
        </div>
      ))}
    </dl>
  )
}
