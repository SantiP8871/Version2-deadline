'use client'

import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Hourglass,
  Link2,
  Pencil,
  RotateCcw,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Deadline, Importance } from '@/lib/types'
import { deadlineName, getImportance, getTypeLabel } from '@/lib/types'
import { countdownLabel, daysUntil, formatShortDate } from '@/lib/date-utils'
import { deleteDeadline, getDeadlineById, getSubject, updateDeadline } from '@/lib/store'

const IMPORTANCE_VAR: Record<Importance, string> = {
  bajo: 'var(--imp-bajo)',
  medio: 'var(--imp-medio)',
  alto: 'var(--imp-alto)',
  critico: 'var(--imp-critico)',
}

interface DeadlineItemProps {
  deadline: Deadline
  onLoadResult: (deadline: Deadline) => void
  onEdit: (deadline: Deadline) => void
}

export function DeadlineItem({ deadline, onLoadResult, onEdit }: DeadlineItemProps) {
  const subject = getSubject(deadline.subjectId)
  const days = daysUntil(deadline.date)
  const isPending = deadline.status === 'pendiente'
  // Estado intermedio: cumplido pero sin resultado registrado todavía
  const isWaiting = deadline.status === 'cumplido' && deadline.result == null
  const hasResult = deadline.status === 'cumplido' && deadline.result != null
  const overdue = isPending && days < 0
  const urgent = isPending && days >= 0 && days <= 3

  const linkedOrigin = deadline.linkedToId ? getDeadlineById(deadline.linkedToId) : undefined
  const isLinked = deadline.linkedToId != null

  const impColor = IMPORTANCE_VAR[deadline.importance]

  return (
    <li
      className={`flex items-start gap-2.5 rounded-lg border p-2.5 ${
        hasResult
          ? 'bg-secondary/40 opacity-70'
          : overdue
            ? 'border-overdue/30 bg-overdue/8'
            : urgent
              ? 'border-warning/30 bg-warning/8'
              : 'bg-secondary/40'
      }`}
      style={{ borderLeft: `3px solid ${subject.color}` }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium">{deadlineName(deadline)}</span>
          <Badge variant="outline" className="text-[10px]">
            {getTypeLabel(deadline.type)}
          </Badge>
          {deadline.mode === 'grupal' && (
            <Badge variant="outline" className="gap-1 text-[10px] text-info">
              <Users className="size-2.5" aria-hidden="true" />
              Grupal
            </Badge>
          )}
          <span
            className="rounded px-1.5 py-px text-[10px] font-medium"
            style={{
              color: impColor,
              backgroundColor: `color-mix(in oklab, ${impColor} 15%, transparent)`,
            }}
          >
            {getImportance(deadline.importance).label}
          </span>
        </div>
        {isLinked && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-linked">
            <Link2 className="size-3" aria-hidden="true" />
            {getTypeLabel(deadline.type)} de {linkedOrigin ? deadlineName(linkedOrigin) : 'plazo original'}
          </p>
        )}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ backgroundColor: subject.color }} />
            {subject.name}
          </span>
          {deadline.mode === 'grupal' && deadline.assignedPart && (
            <span className="text-info">Mi parte: {deadline.assignedPart}</span>
          )}
          <span>{formatShortDate(deadline.date)}</span>
          {isPending && (
            <span
              className={`inline-flex items-center gap-1 font-mono font-semibold ${
                overdue ? 'text-overdue' : urgent ? 'text-warning' : 'text-foreground/80'
              }`}
            >
              <Clock className="size-3" aria-hidden="true" />
              {overdue ? `Vencido · ${countdownLabel(deadline.date)}` : countdownLabel(deadline.date)}
            </span>
          )}
          {isWaiting && (
            <span className="inline-flex items-center gap-1 font-semibold text-info">
              <Hourglass className="size-3" aria-hidden="true" />
              Cumplido · esperando resultado
            </span>
          )}
          {hasResult && (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                deadline.result === 'aprobado' ? 'text-success' : 'text-danger'
              }`}
            >
              {deadline.result === 'aprobado' ? (
                <CheckCircle2 className="size-3" aria-hidden="true" />
              ) : (
                <XCircle className="size-3" aria-hidden="true" />
              )}
              {deadline.result === 'aprobado' ? 'Aprobado' : 'Reprobado'}
              {deadline.grade != null ? ` · Nota ${deadline.grade}` : ''}
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {isPending && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-success hover:text-success"
            onClick={() => updateDeadline(deadline.id, { status: 'cumplido', result: null, grade: null })}
            aria-label="Marcar como cumplido"
            title="Marcar como cumplido"
          >
            <Check className="size-4" />
          </Button>
        )}
        {isWaiting && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-info hover:text-info"
              onClick={() => onLoadResult(deadline)}
              aria-label="Cargar resultado"
              title="Cargar resultado"
            >
              <ClipboardCheck className="size-3.5" />
              Cargar resultado
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              onClick={() => updateDeadline(deadline.id, { status: 'pendiente', result: null, grade: null })}
              aria-label="Volver a pendiente"
              title="Volver a pendiente"
            >
              <RotateCcw className="size-4" />
            </Button>
          </>
        )}
        {hasResult && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            onClick={() => updateDeadline(deadline.id, { status: 'cumplido', result: null, grade: null })}
            aria-label="Quitar resultado (volver a esperando resultado)"
            title="Quitar resultado"
          >
            <RotateCcw className="size-4" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          onClick={() => onEdit(deadline)}
          aria-label="Editar"
          title="Editar"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground hover:text-destructive"
          onClick={() => deleteDeadline(deadline.id)}
          aria-label="Eliminar"
          title="Eliminar"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  )
}
