'use client'

import { useMemo, useState } from 'react'
import {
  CalendarDays,
  Flame,
  GraduationCap,
  Layers,
  Plus,
  Settings,
  SlidersHorizontal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Deadline, SubjectId } from '@/lib/types'
import { useCareer, useDeadlines } from '@/lib/store'
import { CalendarView } from './calendar-view'
import { CareerBadge } from './career-badge'
import { CriteriaDialog } from './subjects-view'
import { DataBackup } from './data-backup'
import { DayDialog } from './day-dialog'
import { DeadlineForm } from './deadline-form'
import { ResultDialog } from './result-dialog'
import { StatsBar } from './stats-bar'
import { SubjectFilter } from './subject-filter'
import { SubjectsView } from './subjects-view'
import { ThemeSelector } from './theme-selector'
import { UpcomingPanel } from './upcoming-panel'

type View = 'calendario' | 'materias'

export function DeadlineHeatApp() {
  const deadlines = useDeadlines()
  const career = useCareer()
  // Sin materias configuradas → guiar al setup antes de poder cargar plazos
  const needsSetup = career.subjects.length === 0
  const [configOpen, setConfigOpen] = useState(false)
  const [criteriaOpen, setCriteriaOpen] = useState(false)
  const [view, setView] = useState<View>('calendario')

  const [filter, setFilter] = useState<SubjectId | null>(null)
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Deadline | null>(null)
  const [defaultDate, setDefaultDate] = useState<string | null>(null)
  const [dayOpen, setDayOpen] = useState<string | null>(null)
  const [completing, setCompleting] = useState<Deadline | null>(null)

  const filtered = useMemo(
    () => (filter ? deadlines.filter((d) => d.subjectId === filter) : deadlines),
    [deadlines, filter],
  )

  const openNewForm = (date?: string) => {
    setEditing(null)
    setDefaultDate(date ?? null)
    setDayOpen(null)
    setFormOpen(true)
  }

  const openEditForm = (deadline: Deadline) => {
    setEditing(deadline)
    setDayOpen(null)
    setFormOpen(true)
  }

  // Abre el modal de "Registrar resultado" — acción separada de marcar como cumplido
  const openLoadResult = (deadline: Deadline) => {
    setDayOpen(null)
    setCompleting(deadline)
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-3 pb-20 sm:p-5 sm:pb-8">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Flame className="size-6 text-primary" aria-hidden="true" />
            DeadlineHeat
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm text-pretty">
            Tus plazos académicos, priorizados por carga y urgencia. 100% local y privado.
          </p>
          <div className="mt-1.5">
            <CareerBadge open={configOpen} onOpenChange={setConfigOpen} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="icon" aria-label="Configuración">
                    <Settings className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent>
                <DropdownMenuLabel>Configuración</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setConfigOpen(true)}>
                  <GraduationCap className="size-4" />
                  Editar carrera y materias
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCriteriaOpen(true)}>
                  <SlidersHorizontal className="size-4" />
                  Criterio de aprobación por defecto
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ThemeSelector />
            <DataBackup />
          </div>
          {view === 'calendario' && (
            <Button
              onClick={() => openNewForm()}
              disabled={needsSetup}
              className="hidden sm:inline-flex"
            >
              <Plus className="size-4" />
              Nuevo plazo
            </Button>
          )}
        </div>
      </header>

      <div
        className="grid grid-cols-2 gap-1 rounded-lg bg-secondary/60 p-1 sm:max-w-xs"
        role="tablist"
        aria-label="Vista"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'calendario'}
          onClick={() => setView('calendario')}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
            view === 'calendario' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          }`}
        >
          <CalendarDays className="size-4" />
          Calendario
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'materias'}
          onClick={() => setView('materias')}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
            view === 'materias' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          }`}
        >
          <Layers className="size-4" />
          Materias
        </button>
      </div>

      {needsSetup && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">Configurá tu carrera para empezar</p>
            <p className="text-xs text-muted-foreground text-pretty">
              Definí el nombre de tu carrera, su duración y tus materias. Recién ahí vas a poder
              cargar plazos.
            </p>
          </div>
          <Button onClick={() => setConfigOpen(true)} className="shrink-0">
            <GraduationCap className="size-4" />
            Configurar carrera
          </Button>
        </div>
      )}

      {view === 'calendario' ? (
        <>
          <StatsBar deadlines={filtered} />

          <SubjectFilter selected={filter} onSelect={setFilter} />

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
            <CalendarView
              deadlines={filtered}
              month={month}
              onMonthChange={setMonth}
              onDayClick={setDayOpen}
            />
            <UpcomingPanel
              deadlines={filtered}
              onLoadResult={openLoadResult}
              onEdit={openEditForm}
            />
          </div>

          {/* Floating add button on mobile */}
          <Button
            onClick={() => openNewForm()}
            size="icon"
            disabled={needsSetup}
            className="fixed bottom-4 right-4 z-40 size-13 rounded-full shadow-lg sm:hidden"
            aria-label="Nuevo plazo"
          >
            <Plus className="size-6" />
          </Button>
        </>
      ) : (
        <SubjectsView />
      )}

      <DeadlineForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        defaultDate={defaultDate}
      />
      <DayDialog
        date={dayOpen}
        deadlines={filtered}
        onClose={() => setDayOpen(null)}
        onAdd={openNewForm}
        onLoadResult={openLoadResult}
        onEdit={openEditForm}
      />
      <ResultDialog deadline={completing} onClose={() => setCompleting(null)} />
      <CriteriaDialog
        open={criteriaOpen}
        onOpenChange={setCriteriaOpen}
        promocion={career.gradeConfig.promocion}
        regular={career.gradeConfig.regular}
      />
    </main>
  )
}
