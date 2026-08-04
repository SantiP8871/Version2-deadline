'use client'

import { Moon, Palette, Sun } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Theme } from '@/lib/store'
import { setTheme, useTheme } from '@/lib/store'

const OPTIONS: { value: Theme; label: string; icon: typeof Moon }[] = [
  { value: 'oscuro', label: 'Oscuro', icon: Moon },
  { value: 'claro', label: 'Claro', icon: Sun },
  { value: 'pastel', label: 'Pastel', icon: Palette },
]

export function ThemeSelector() {
  const theme = useTheme()
  const current = OPTIONS.find((o) => o.value === theme) ?? OPTIONS[0]

  return (
    <Select value={theme} onValueChange={(v) => setTheme((v as Theme) ?? 'oscuro')}>
      <SelectTrigger size="sm" className="w-[7.5rem] gap-1.5" aria-label="Tema visual">
        <SelectValue>
          {() => (
            <>
              <current.icon className="size-4 text-muted-foreground" aria-hidden="true" />
              {current.label}
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            <opt.icon className="size-4 text-muted-foreground" aria-hidden="true" />
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
