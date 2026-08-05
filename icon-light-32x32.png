import type { Deadline } from './types'
import { getImportance } from './types'

/** Sum of importance weights per ISO date. */
export function buildHeatMap(deadlines: Deadline[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const d of deadlines) {
    map.set(d.date, (map.get(d.date) ?? 0) + getImportance(d.importance).weight)
  }
  return map
}

/** 0–4 heat level from a weight sum. */
export function heatLevel(weight: number): number {
  if (weight <= 0) return 0
  if (weight <= 2) return 1
  if (weight <= 4) return 2
  if (weight <= 7) return 3
  return 4
}

/** Background color per heat level (theme-aware, see globals.css). */
export const HEAT_COLORS = [
  'transparent',
  'var(--heat-1)',
  'var(--heat-2)',
  'var(--heat-3)',
  'var(--heat-4)',
] as const

/** Solid swatch colors for the legend (theme-aware, see globals.css). */
export const HEAT_LEGEND = [
  'var(--heat-leg-0)',
  'var(--heat-leg-1)',
  'var(--heat-leg-2)',
  'var(--heat-leg-3)',
  'var(--heat-leg-4)',
] as const
