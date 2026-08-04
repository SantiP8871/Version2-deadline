// Lógica de seguimiento académico: promedio de notas y estado sugerido
// (regular / promoción / libre) según umbrales configurables por el usuario.
// El estado siempre puede sobreescribirse a mano (statusOverride).

import type { AcademicStatus, GradeConfig, GradeEntry, Subject } from './types'

/** Promedio de las notas cargadas, o null si no hay ninguna. */
export function gradeAverage(grades: GradeEntry[] | undefined): number | null {
  if (!grades || grades.length === 0) return null
  const sum = grades.reduce((acc, g) => acc + g.value, 0)
  return sum / grades.length
}

/** Promedio redondeado a 2 decimales para mostrar. */
export function formatAverage(avg: number | null): string {
  if (avg == null) return '—'
  return (Math.round(avg * 100) / 100).toString()
}

/**
 * Estado sugerido a partir de las notas y los umbrales.
 * - Sin notas → "en curso"
 * - promedio ≥ promoción → "promociona"
 * - promedio ≥ regular → "regular"
 * - por debajo → "libre"
 * Nunca sugiere "aprobada": ese estado es una decisión manual (ej. aprobó el final).
 */
export function suggestStatus(subject: Subject, config: GradeConfig): AcademicStatus {
  const avg = gradeAverage(subject.grades)
  if (avg == null) return 'en-curso'
  if (avg >= config.promocion) return 'promocion'
  if (avg >= config.regular) return 'regular'
  return 'libre'
}

/** Estado efectivo: el override manual si existe, si no el sugerido. */
export function effectiveStatus(subject: Subject, config: GradeConfig): AcademicStatus {
  return subject.statusOverride ?? suggestStatus(subject, config)
}

export interface StatusMeta {
  label: string
  description: string
  /** Clase para el punto/indicador de color. */
  dotClass: string
  /** Clases para el badge (fondo translúcido + texto). */
  badgeClass: string
}

export const STATUS_META: Record<AcademicStatus, StatusMeta> = {
  'en-curso': {
    label: 'En curso',
    description: 'Todavía sin notas suficientes para definir tu situación.',
    dotClass: 'bg-muted-foreground',
    badgeClass: 'bg-secondary text-muted-foreground',
  },
  regular: {
    label: 'Regular',
    description: 'Alcanzás la regularidad: rendís final para aprobar.',
    dotClass: 'bg-info',
    badgeClass: 'bg-info/15 text-info',
  },
  promocion: {
    label: 'Promociona',
    description: 'Tu promedio alcanza para promocionar sin final.',
    dotClass: 'bg-success',
    badgeClass: 'bg-success/15 text-success',
  },
  aprobada: {
    label: 'Aprobada',
    description: 'Materia aprobada y cerrada.',
    dotClass: 'bg-success',
    badgeClass: 'bg-success/15 text-success',
  },
  libre: {
    label: 'Libre',
    description: 'El promedio no alcanza la regularidad.',
    dotClass: 'bg-danger',
    badgeClass: 'bg-danger/15 text-danger',
  },
}

/** Orden lógico para mostrar opciones de estado en selectores. */
export const STATUS_ORDER: AcademicStatus[] = [
  'en-curso',
  'regular',
  'promocion',
  'aprobada',
  'libre',
]
