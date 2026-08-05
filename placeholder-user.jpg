// All dates handled as local dates in yyyy-mm-dd to avoid timezone shifts.

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** Whole days between today and the given ISO date. Negative = past. */
export function daysUntil(iso: string): number {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = parseLocalDate(iso)
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}

export function countdownLabel(iso: string): string {
  const days = daysUntil(iso)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  if (days === -1) return 'Ayer'
  if (days < 0) return `Hace ${Math.abs(days)} días`
  return `En ${days} días`
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export function monthLabel(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}

export const MONTH_NAMES_SHORT = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
]

const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const WEEKDAY_HEADERS = DAY_NAMES_SHORT

export function formatLongDate(iso: string): string {
  const d = parseLocalDate(iso)
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  return `${dayNames[d.getDay()]} ${d.getDate()} de ${MONTH_NAMES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`
}

export function formatShortDate(iso: string): string {
  const d = parseLocalDate(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Rango de fechas (ISO inclusivo) de un cuatrimestre.
 * Convención: 1° cuatrimestre = enero–junio, 2° = julio–diciembre.
 * offset 0 = cuatrimestre actual, -1 = anterior.
 */
export function semesterRange(offset: 0 | -1 = 0): { start: string; end: string } {
  const now = new Date()
  let year = now.getFullYear()
  let half = now.getMonth() < 6 ? 0 : 1 // 0 = ene–jun, 1 = jul–dic
  if (offset === -1) {
    if (half === 0) {
      half = 1
      year -= 1
    } else {
      half = 0
    }
  }
  const start = `${year}-${half === 0 ? '01' : '07'}-01`
  const end = `${year}-${half === 0 ? '06-30' : '12-31'}`
  return { start, end }
}

/** "2026-08-15" → "2026-08" */
export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

/** "2026-08" → "Agosto 2026" */
export function monthKeyLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return `${MONTH_NAMES[m - 1]} ${y}`
}

/**
 * Builds a Monday-first grid of full weeks covering the given month.
 * Returns an array of weeks, each week an array of 7 Dates.
 */
export function buildMonthGrid(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1)
  // getDay(): 0=Sun..6=Sat → offset to Monday-first
  const offset = (first.getDay() + 6) % 7
  const start = new Date(year, month, 1 - offset)
  const weeks: Date[][] = []
  const cursor = new Date(start)
  do {
    const week: Date[] = []
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  } while (cursor.getMonth() === month)
  return weeks
}
