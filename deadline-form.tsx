'use client'

import { useRef, useState } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { backupFileName, exportData, importData } from '@/lib/store'

type Feedback = { kind: 'ok' | 'error'; message: string } | null

export function DataBackup() {
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleExport = () => {
    try {
      const blob = new Blob([JSON.stringify(exportData(), null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = backupFileName()
      a.click()
      URL.revokeObjectURL(url)
      setFeedback({ kind: 'ok', message: 'Respaldo descargado correctamente.' })
    } catch {
      setFeedback({ kind: 'error', message: 'No se pudo generar el respaldo.' })
    }
  }

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const result = importData(parsed)
      if (result.ok) {
        setFeedback({ kind: 'ok', message: 'Datos restaurados correctamente.' })
      } else {
        setFeedback({ kind: 'error', message: result.error ?? 'No se pudo importar.' })
      }
    } catch {
      setFeedback({ kind: 'error', message: 'El archivo no es un JSON válido.' })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        onClick={() => {
          setFeedback(null)
          setOpen(true)
        }}
        aria-label="Respaldo de datos"
        title="Respaldo de datos"
      >
        <Database className="size-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Respaldo de datos</DialogTitle>
            <DialogDescription>
              Tus datos se guardan solo en este navegador. Descargá un respaldo para no perderlos o
              restauralo en otro dispositivo.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <Button onClick={handleExport} className="justify-start">
              <Download className="size-4" />
              Exportar datos (.json)
            </Button>
            <Button
              variant="outline"
              onClick={() => fileRef.current?.click()}
              className="justify-start"
            >
              <Upload className="size-4" />
              Importar datos
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFile}
              className="sr-only"
              aria-hidden="true"
            />
            <p className="text-xs text-muted-foreground text-pretty">
              Al importar se reemplazan todos los plazos, materias y notas actuales por los del
              archivo.
            </p>
            {feedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  feedback.kind === 'ok' ? 'text-success' : 'text-danger'
                }`}
              >
                {feedback.message}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
