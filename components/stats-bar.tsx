'use client'

import { useMemo } from 'react'
import { AlertTriangle, CalendarClock, CheckCircle2, ListTodo } from 'lucide-react'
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
    const approved = deadlines.filter((d) => d.result === 'aprobado')
    return { pending: pending.length, thisWeek: thisWeek.length, critical: critical.length, approved: approved.length }
  }, [deadlines])

  const items = [
    { label: 'Pendientes', value: stats.pending, icon: ListTodo, color: 'text-foreground' },
    { label: 'Próximos 7 días', value: stats.thisWeek, icon: CalendarClock, color: 'text-warning' },
    { label: 'Críticos', value: stats.critical, icon: AlertTriangle, color: 'text-danger' },
    { label: 'Aprobados', value: stats.approved, icon: CheckCircle2, color: 'text-success' },
  ]

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="glass-panel flex items-center gap-2.5 rounded-lg border px-3 py-2.5">
          <item.icon className={`size-4 shrink-0 ${item.color}`} aria-hidden="true" />
          <div>
            <dd className={`font-mono text-lg font-bold leading-6 ${item.color}`}>{item.value}</dd>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
          </div>
        </div>
      ))}
    </dl>
  )
}
