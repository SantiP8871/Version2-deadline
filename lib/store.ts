'use client'

import { useSyncExternalStore } from 'react'
import { todayISO } from './date-utils'
import type { CareerContext, Deadline, GradeConfig, Period, Subject } from './types'
import {
  currentPeriod,
  DEFAULT_CAREER,
  DEFAULT_GRADE_CONFIG,
  LEGACY_SUBJECTS,
  UNKNOWN_SUBJECT,
} from './types'

const STORAGE_KEY = 'deadlineheat-plazos-v1'
const CAREER_KEY = 'deadlineheat-carrera-v1'
const EMPTY: Deadline[] = []

let cache: Deadline[] | null = null
const listeners = new Set<() => void>()

/** Migra datos guardados con esquemas anteriores (pre-addendums) */
function migrate(raw: unknown[]): Deadline[] {
  return raw.map((item) => {
    const d = item as Record<string, unknown>
    // Tipos viejos: parcial/coloquio/otro ya no existen
    let type = d.type as string
    if (type === 'parcial' || type === 'coloquio') type = 'examen'
    else if (type === 'otro') type = 'tp'
    // Resultado viejo: "desaprobado" pasa a "reprobado"
    let result = (d.result as string | null) ?? null
    if (result === 'desaprobado') result = 'reprobado'
    const modality = d.modality as string
    return {
      ...d,
      type,
      result,
      mode: (d.mode as string) === 'grupal' ? 'grupal' : 'individual',
      assignedPart: (d.assignedPart as string | null) ?? null,
      linkedToId: (d.linkedToId as string | null) ?? null,
      // Addendum 6: plazos guardados antes de estos campos → defaults seguros
      modality: modality === 'oral' || modality === 'escrito' ? modality : null,
      mandatoryPass: Boolean(d.mandatoryPass),
      countsTowardAverage: d.countsTowardAverage !== false,
    } as Deadline
  })
}

function read(): Deadline[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    cache = raw ? migrate(JSON.parse(raw) as unknown[]) : []
  } catch {
    cache = []
  }
  return cache
}

function write(next: Deadline[]) {
  cache = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // storage full or unavailable — state still lives in memory
  }
  listeners.forEach((listener) => listener())
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
}

export function addDeadline(
  input: Omit<Deadline, 'id' | 'status' | 'result' | 'grade' | 'countsTowardAverage'>,
): Deadline {
  const deadline: Deadline = {
    ...input,
    id: newId(),
    status: 'pendiente',
    result: null,
    grade: null,
    countsTowardAverage: true,
  }
  write([...read(), deadline])
  return deadline
}

export function updateDeadline(id: string, patch: Partial<Deadline>) {
  write(read().map((d) => (d.id === id ? { ...d, ...patch } : d)))
}

export function deleteDeadline(id: string) {
  write(read().filter((d) => d.id !== id))
}

export function getDeadlineById(id: string): Deadline | undefined {
  return read().find((d) => d.id === id)
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

function getSnapshot(): Deadline[] {
  if (typeof window === 'undefined') return EMPTY
  return read()
}

function getServerSnapshot(): Deadline[] {
  return EMPTY
}

export function useDeadlines(): Deadline[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

// ── Contexto de carrera (Addendum 2) ─────────────────────────────

let careerCache: CareerContext | null = null
const careerListeners = new Set<() => void>()

/** Completa los campos académicos que puedan faltar en materias guardadas antes. */
function normalizeSubject(s: Subject, fallbackPeriod: Period): Subject {
  return {
    ...s,
    kind: s.kind === 'taller' ? 'taller' : 'materia',
    period: s.period ?? fallbackPeriod,
    grades: Array.isArray(s.grades) ? s.grades : [],
    statusOverride: s.statusOverride ?? null,
    professor: typeof s.professor === 'string' ? s.professor : undefined,
    gradeConfig: s.gradeConfig ?? null,
    schedule: s.schedule ?? null,
  }
}

function readCareer(): CareerContext {
  if (careerCache) return careerCache
  try {
    const raw = localStorage.getItem(CAREER_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<CareerContext>) : {}
    let subjects = Array.isArray(parsed.subjects) ? (parsed.subjects as Subject[]) : null
    // Migración: configuraciones anteriores no tenían materias propias.
    // Si ya hay plazos cargados, referencian las materias precargadas viejas.
    if (!subjects) {
      subjects = read().length > 0 ? LEGACY_SUBJECTS : []
    }
    const merged: CareerContext = { ...DEFAULT_CAREER, ...parsed, subjects }
    const fallbackPeriod = currentPeriod(merged)
    merged.subjects = merged.subjects.map((s) => normalizeSubject(s, fallbackPeriod))
    merged.gradeConfig = { ...DEFAULT_GRADE_CONFIG, ...(parsed.gradeConfig ?? {}) }
    careerCache = merged
  } catch {
    careerCache = DEFAULT_CAREER
  }
  return careerCache
}

/** Resuelve una materia por id contra la configuración actual del usuario. */
export function getSubject(id: string): Subject {
  if (typeof window === 'undefined') return UNKNOWN_SUBJECT
  return readCareer().subjects.find((s) => s.id === id) ?? { ...UNKNOWN_SUBJECT, id }
}

export function setCareer(next: CareerContext) {
  careerCache = next
  try {
    localStorage.setItem(CAREER_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  careerListeners.forEach((listener) => listener())
}

/** Actualiza una materia puntual (notas, estado, tipo, período…). */
export function updateSubject(id: string, patch: Partial<Subject>) {
  const career = readCareer()
  setCareer({
    ...career,
    subjects: career.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  })
}

/** Agrega una materia ya construida (usado para materias de períodos pasados). */
export function addSubjectToCareer(subject: Subject) {
  const career = readCareer()
  setCareer({ ...career, subjects: [...career.subjects, subject] })
}

/** Elimina una materia de la configuración. */
export function removeSubjectFromCareer(id: string) {
  const career = readCareer()
  setCareer({ ...career, subjects: career.subjects.filter((s) => s.id !== id) })
}

/** Actualiza los umbrales de aprobación/promoción. */
export function setGradeConfig(config: GradeConfig) {
  const career = readCareer()
  setCareer({ ...career, gradeConfig: config })
}

function subscribeCareer(callback: () => void) {
  careerListeners.add(callback)
  return () => {
    careerListeners.delete(callback)
  }
}

function getCareerSnapshot(): CareerContext {
  if (typeof window === 'undefined') return DEFAULT_CAREER
  return readCareer()
}

export function useCareer(): CareerContext {
  return useSyncExternalStore(subscribeCareer, getCareerSnapshot, () => DEFAULT_CAREER)
}

// ── Tema visual (Addendum: nuevas implementaciones) ──────────────

export type Theme = 'oscuro' | 'claro' | 'pastel'
const THEME_KEY = 'deadlineheat-tema-v1'
const THEME_CLASSES: Record<Theme, string | null> = {
  oscuro: null,
  claro: 'theme-light',
  pastel: 'theme-pastel',
}

let themeCache: Theme | null = null
const themeListeners = new Set<() => void>()

function readTheme(): Theme {
  if (themeCache) return themeCache
  try {
    const raw = localStorage.getItem(THEME_KEY)
    themeCache = raw === 'claro' || raw === 'pastel' ? raw : 'oscuro'
  } catch {
    themeCache = 'oscuro'
  }
  return themeCache
}

function applyThemeClass(theme: Theme) {
  const root = document.documentElement
  root.classList.remove('theme-light', 'theme-pastel')
  const cls = THEME_CLASSES[theme]
  if (cls) root.classList.add(cls)
}

export function setTheme(next: Theme) {
  themeCache = next
  applyThemeClass(next)
  try {
    localStorage.setItem(THEME_KEY, next)
  } catch {
    // ignore
  }
  themeListeners.forEach((listener) => listener())
}

function subscribeTheme(callback: () => void) {
  themeListeners.add(callback)
  return () => {
    themeListeners.delete(callback)
  }
}

function getThemeSnapshot(): Theme {
  if (typeof window === 'undefined') return 'oscuro'
  return readTheme()
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => 'oscuro' as Theme)
}

// ── Respaldo: exportar / importar todos los datos ────────────────

export interface BackupData {
  app: 'deadlineheat'
  version: 1
  exportedAt: string
  deadlines: Deadline[]
  career: CareerContext
  theme: Theme
}

/** Reúne todo el estado local en un objeto serializable. */
export function exportData(): BackupData {
  return {
    app: 'deadlineheat',
    version: 1,
    exportedAt: new Date().toISOString(),
    deadlines: read(),
    career: readCareer(),
    theme: readTheme(),
  }
}

/** Nombre de archivo sugerido para el respaldo, ej. "deadlineheat-2026-08-04.json". */
export function backupFileName(): string {
  return `deadlineheat-${todayISO()}.json`
}

/**
 * Valida y aplica un respaldo. Reemplaza plazos + carrera + tema.
 * Devuelve un error legible si el archivo no es válido.
 */
export function importData(parsed: unknown): { ok: boolean; error?: string } {
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'El archivo no tiene un formato válido.' }
  }
  const data = parsed as Partial<BackupData>
  if (data.app !== 'deadlineheat') {
    return { ok: false, error: 'Este archivo no es un respaldo de DeadlineHeat.' }
  }
  if (!Array.isArray(data.deadlines) || !data.career || typeof data.career !== 'object') {
    return { ok: false, error: 'El respaldo está incompleto o dañado.' }
  }
  // Aplica plazos (con migración de esquemas viejos) y carrera (normalizando materias).
  write(migrate(data.deadlines as unknown[]))
  const mergedCareer: CareerContext = { ...DEFAULT_CAREER, ...data.career }
  const fallbackPeriod = currentPeriod(mergedCareer)
  mergedCareer.subjects = (mergedCareer.subjects ?? []).map((s) =>
    normalizeSubject(s, fallbackPeriod),
  )
  mergedCareer.gradeConfig = { ...DEFAULT_GRADE_CONFIG, ...(data.career.gradeConfig ?? {}) }
  setCareer(mergedCareer)
  if (data.theme === 'claro' || data.theme === 'pastel' || data.theme === 'oscuro') {
    setTheme(data.theme)
  }
  return { ok: true }
}
