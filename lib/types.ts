// ── Materias dinámicas (Addendum 5) ──────────────────────────────
// Las materias las define el usuario; cada una recibe automáticamente
// un color identificatorio (variable CSS tematizada, ver globals.css).

export interface Subject {
  id: string
  name: string
  color: string // variable CSS, ej. 'var(--subject-1)'
  // ── Seguimiento académico (opcionales → migración segura) ──
  kind?: SubjectKind // materia (default) o taller — solo etiqueta
  period?: Period // cuatrimestre/año de cursada (default: período actual)
  grades?: GradeEntry[] // notas cargadas manualmente
  statusOverride?: AcademicStatus | null // estado forzado a mano; null = usar sugerido
  professor?: string // nombre del profesor/a — opcional, puede no saberse
  gradeConfig?: GradeConfig | null // criterio propio de la materia; null/ausente = usar el de la carrera
  schedule?: DaySchedule | null // días y horarios de cursada; null/ausente = no definido
}

export type SubjectId = string

/** Materia común vs. taller (por ahora solo cambia la etiqueta visible). */
export type SubjectKind = 'materia' | 'taller'

/** Período académico: año de carrera + cuatrimestre. */
export interface Period {
  year: number
  semester: 1 | 2
}

/** Una nota cargada manualmente dentro de una materia. */
export interface GradeEntry {
  id: string
  label: string // ej. "1er parcial", "TP integrador"
  value: number // 1..10
}

/** Situación de la materia respecto a la regularización/promoción. */
export type AcademicStatus = 'en-curso' | 'regular' | 'promocion' | 'aprobada' | 'libre'

/** Umbrales configurables para sugerir el estado según el promedio. */
export interface GradeConfig {
  promocion: number // promedio ≥ este valor → promociona
  regular: number // promedio ≥ este valor (y < promoción) → regular; por debajo → libre
}

export const DEFAULT_GRADE_CONFIG: GradeConfig = { promocion: 7, regular: 4 }

/** Una franja horaria: días específicos + hora inicio/fin */
export interface TimeSlot {
  days: ('monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday')[]
  startTime: string | null // HH:MM
  endTime: string | null // HH:MM
}

/** Horario de cursada: puede haber múltiples franjas (ej. Lu-Mi 9-12, Ma 14-16) */
export interface DaySchedule {
  slots: TimeSlot[]
}

/** Paleta cíclica de colores identificatorios para materias nuevas. */
export const SUBJECT_COLOR_VARS = [
  'var(--subject-1)',
  'var(--subject-2)',
  'var(--subject-3)',
  'var(--subject-4)',
  'var(--subject-5)',
  'var(--subject-6)',
  'var(--subject-7)',
  'var(--subject-8)',
] as const

export function subjectColorFor(index: number): string {
  return SUBJECT_COLOR_VARS[index % SUBJECT_COLOR_VARS.length]
}

/** Abreviatura corta derivada del nombre (ej. "Lógica y Estructura de Datos" → "LED"). */
export function subjectShort(name: string): string {
  const words = name
    .split(/[\s/-]+/)
    .filter((w) => w.length > 2 || /^\d/.test(w) || /[A-ZÁÉÍÓÚ0-9]/.test(w))
  if (words.length === 0) return name.slice(0, 3).toUpperCase()
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Materia fantasma para plazos cuya materia fue eliminada de la configuración. */
export const UNKNOWN_SUBJECT: Subject = {
  id: '__unknown__',
  name: 'Materia eliminada',
  color: 'var(--imp-bajo)',
}

/** Materias de la versión anterior, solo para migrar datos ya guardados. */
export const LEGACY_SUBJECTS: Subject[] = [
  { id: 'comunicacion', name: 'Comunicación', color: 'var(--subject-1)' },
  { id: 'udi2', name: 'UDI 2', color: 'var(--subject-2)' },
  { id: 'matematica', name: 'Matemática', color: 'var(--subject-3)' },
  { id: 'administracion', name: 'Administración', color: 'var(--subject-4)' },
  { id: 'tecnologia-informacion', name: 'Tecnología de la Información', color: 'var(--subject-5)' },
  { id: 'logica-estructura-datos', name: 'Lógica y Estructura de Datos', color: 'var(--subject-6)' },
  { id: 'ingenieria-software-1', name: 'Ingeniería de Software 1', color: 'var(--subject-7)' },
  { id: 'sistemas-operativos', name: 'Sistemas Operativos', color: 'var(--subject-8)' },
]

// Base types selectable when creating a deadline (Addendum 2)
// "tarea" es más simple: no dispara el flujo de recuperatorio/final vinculado.
export const DEADLINE_TYPES = [
  { id: 'tp', label: 'Trabajo práctico' },
  { id: 'examen', label: 'Examen' },
  { id: 'tarea', label: 'Tarea' },
] as const

// Modalidad — aplica solo a TP y Examen (Addendum 6)
export const MODALITY_OPTIONS = [
  { id: 'oral', label: 'Oral' },
  { id: 'escrito', label: 'Escrito' },
] as const

export type DeadlineModality = (typeof MODALITY_OPTIONS)[number]['id']

export function getModalityLabel(modality: DeadlineModality | null): string | null {
  return MODALITY_OPTIONS.find((m) => m.id === modality)?.label ?? null
}

/** Tipos que admiten modalidad oral/escrito. */
export function typeAllowsModality(type: DeadlineType): boolean {
  return type === 'tp' || type === 'examen'
}

const dayNames: Record<TimeSlot['days'][number], string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
}

export function formatSchedule(schedule: DaySchedule | null | undefined): string | null {
  if (!schedule || !schedule.slots.length) return null
  return schedule.slots
    .map((slot) => {
      const dayLabels = slot.days.map((d) => dayNames[d]).join(', ')
      if (slot.startTime && slot.endTime) {
        return `${dayLabels} ${slot.startTime}-${slot.endTime}`
      }
      return dayLabels
    })
    .join(' | ')
}

// Types only created via the "reprobado" linked-instance flow (Addendum 2)
export const LINKED_TYPES = [
  { id: 'recuperatorio', label: 'Recuperatorio' },
  { id: 'final', label: 'Final' },
] as const

export type DeadlineType = (typeof DEADLINE_TYPES)[number]['id'] | (typeof LINKED_TYPES)[number]['id']

export function getTypeLabel(id: DeadlineType) {
  return (
    DEADLINE_TYPES.find((t) => t.id === id)?.label ??
    LINKED_TYPES.find((t) => t.id === id)?.label ??
    'Trabajo práctico'
  )
}

export const IMPORTANCE_LEVELS = [
  { id: 'bajo', label: 'Bajo', weight: 1 },
  { id: 'medio', label: 'Medio', weight: 2 },
  { id: 'alto', label: 'Alto', weight: 3 },
  { id: 'critico', label: 'Crítico', weight: 5 },
] as const

export type Importance = (typeof IMPORTANCE_LEVELS)[number]['id']

export function getImportance(id: Importance) {
  return IMPORTANCE_LEVELS.find((l) => l.id === id) ?? IMPORTANCE_LEVELS[1]
}

export type DeadlineStatus = 'pendiente' | 'cumplido'
export type DeadlineResult = 'aprobado' | 'reprobado' | null

// Addendum 1: individual vs. grupal
export type DeadlineMode = 'individual' | 'grupal'

export interface Deadline {
  id: string
  title: string
  subjectId: SubjectId
  type: DeadlineType
  date: string // yyyy-mm-dd
  importance: Importance
  status: DeadlineStatus
  result: DeadlineResult
  grade: number | null
  // Addendum 1
  mode: DeadlineMode
  assignedPart: string | null // "mi parte / tema asignado" cuando es grupal
  // Addendum 2: instancia vinculada (recuperatorio / final) al plazo original
  linkedToId: string | null
  // Addendum 6: modalidad (solo TP/Examen), requisito obligatorio para promocionar
  // aunque no lleve nota, y si la nota cuenta para el promedio de la materia.
  modality: DeadlineModality | null
  mandatoryPass: boolean
  countsTowardAverage: boolean
}

/** Nombre visible de un plazo: título, o el tipo como fallback */
export function deadlineName(d: Pick<Deadline, 'title' | 'type'>) {
  return d.title || getTypeLabel(d.type)
}

// Addendum 5: carrera configurable (nombre, duración, materias)
export interface CareerContext {
  name: string
  year: number // 1..totalYears
  semester: 1 | 2 // cuatrimestre
  totalYears: number
  subjects: Subject[]
  gradeConfig: GradeConfig
}

export const DEFAULT_CAREER: CareerContext = {
  name: '',
  year: 1,
  semester: 2,
  totalYears: 3,
  subjects: [],
  gradeConfig: DEFAULT_GRADE_CONFIG,
}

const ORDINALS = ['1°', '2°', '3°', '4°', '5°', '6°']

export function careerLabel(c: CareerContext) {
  const position = `Año ${c.year} de ${c.totalYears} — ${ORDINALS[c.semester - 1] ?? `${c.semester}°`} cuatrimestre`
  return c.name ? `${c.name} · ${position}` : position
}

/** Período actual de la carrera (año + cuatrimestre en curso). */
export function currentPeriod(c: Pick<CareerContext, 'year' | 'semester'>): Period {
  return { year: c.year, semester: c.semester }
}

/** Clave estable de un período para ordenar/agrupar, ej. "2026-2". */
export function periodKey(p: Period): string {
  return `${p.year}-${p.semester}`
}

/** Etiqueta legible de un período, ej. "2° cuatrimestre · Año 2". */
export function periodLabel(p: Period): string {
  return `${ORDINALS[p.semester - 1] ?? `${p.semester}°`} cuatrimestre · Año ${p.year}`
}

/** Etiqueta visible del tipo de materia. */
export function subjectKindLabel(kind: SubjectKind | undefined): string {
  return kind === 'taller' ? 'Taller' : 'Materia'
}
