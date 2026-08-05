// Lógica de seguimiento académico: promedio de notas y estado sugerido
// (regular / promoción / libre) según umbrales configurables por el usuario.
// El estado siempre puede sobreescribirse a mano (statusOverride).

import type { AcademicStatus, Deadline, GradeConfig, GradeEntry, Subject } from './types'
import { deadlineName } from './types'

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
 * Estado sugerido a partir del promedio y los umbrales.
 * - Sin notas → "en curso"
 * - promedio ≥ promoción → "promociona" (salvo que `blocked`, ver abajo → "regular")
 * - promedio ≥ regular → "regular"
 * - por debajo → "libre"
 * Nunca sugiere "aprobada": ese estado es una decisión manual (ej. aprobó el final).
 *
 * `blocked` (Addendum 6): true si hay un plazo marcado "obligatorio aprobar para
 * promocionar" que está reprobado — aunque el promedio alcance, no promociona.
 */
export function suggestStatus(
  avg: number | null,
  config: GradeConfig,
  blocked = false,
): AcademicStatus {
  if (avg == null) return 'en-curso'
  if (avg >= config.promocion) return blocked ? 'regular' : 'promocion'
  if (avg >= config.regular) return 'regular'
  return 'libre'
}

/** Estado efectivo: el override manual si existe, si no el sugerido. */
export function effectiveStatus(
  subject: Subject,
  avg: number | null,
  config: GradeConfig,
  blocked = false,
): AcademicStatus {
  return subject.statusOverride ?? suggestStatus(avg, config, blocked)
}

/**
 * Notas provenientes de plazos (TP/Examen/Tarea) cumplidos: con nota numérica
 * cargada y con "cuenta para el promedio" tildado (Addendum 6).
 */
export function deadlineGradeEntries(deadlines: Deadline[]): GradeEntry[] {
  return deadlines
    .filter((d) => d.status === 'cumplido' && d.grade != null && d.countsTowardAverage !== false)
    .map((d) => ({ id: d.id, label: deadlineName(d), value: d.grade as number }))
}

/** Notas manuales de la materia + notas de plazos que cuentan para el promedio. */
export function combinedGrades(subject: Subject, deadlines: Deadline[]): GradeEntry[] {
  return [...(subject.grades ?? []), ...deadlineGradeEntries(deadlines)]
}

/**
 * true si algún plazo "obligatorio aprobar para promocionar" de la materia está
 * cumplido y reprobado — bloquea la promoción aunque el promedio alcance.
 */
export function isBlockedFromPromotion(deadlines: Deadline[]): boolean {
  return deadlines.some((d) => d.mandatoryPass && d.status === 'cumplido' && d.result === 'reprobado')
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

/** Promedio general de la carrera: media de los promedios de las materias con notas. */
export function overallAverage(subjects: Subject[]): number | null {
  const avgs = subjects
    .map((s) => gradeAverage(s.grades))
    .filter((a): a is number => a != null)
  if (avgs.length === 0) return null
  return avgs.reduce((acc, a) => acc + a, 0) / avgs.length
}

/**
 * Una materia está "en riesgo" si su situación es libre, o si arrastra plazos
 * pendientes ya vencidos (señal de que se está atrasando). Nunca marca en
 * riesgo materias ya promocionadas o aprobadas.
 */
export function isAtRisk(status: AcademicStatus, overduePending: number): boolean {
  if (status === 'aprobada' || status === 'promocion') return false
  return status === 'libre' || overduePending > 0
}

/** Rango de notas válido para el cálculo de proyección. */
export const MIN_GRADE = 1
export const MAX_GRADE = 10

export interface Projection {
  /** Promedio que necesitás en las notas que faltan para alcanzar el objetivo. */
  requiredAvg: number
  /** true si ya está garantizado incluso sacando la nota mínima en las que faltan. */
  alreadyMet: boolean
  /** true si es imposible: ni sacando 10 en todas las restantes se llega. */
  impossible: boolean
}

/**
 * Dado el promedio acumulado en `count` notas, calcula qué promedio necesitás
 * en las `remaining` notas que faltan para que el promedio final sea ≥ target.
 *
 * Ej: tenés un 7 (count=1) y faltan 1 (remaining=1) con target 8 →
 * necesitás (8·2 − 7)/1 = 9.
 */
export function projectNeeded(
  grades: GradeEntry[] | undefined,
  remaining: number,
  target: number,
): Projection | null {
  if (remaining <= 0) return null
  const count = grades?.length ?? 0
  const sum = (grades ?? []).reduce((acc, g) => acc + g.value, 0)
  const total = count + remaining
  const requiredSum = target * total - sum
  const requiredAvg = requiredSum / remaining
  return {
    requiredAvg,
    alreadyMet: requiredAvg <= MIN_GRADE,
    impossible: requiredAvg > MAX_GRADE,
  }
}
