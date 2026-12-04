import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  clampPulseTime,
  demoPulseRecord,
  getPulseSelection,
  parsePulseFile,
  unavailableWatchSource,
} from './pulseData.ts'
import type { LivePulseSource, PulseRecord } from './pulseData.ts'

interface ImportFeedback {
  kind: 'success' | 'warning' | 'error'
  message: string
}

export function usePulseRecord(liveSource: LivePulseSource = unavailableWatchSource) {
  const [record, setRecord] = useState(demoPulseRecord)
  const [selectedTime, setSelectedTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [importFeedback, setImportFeedback] = useState<ImportFeedback | null>(null)
  const timeRef = useRef(0)
  const importRequest = useRef(0)
  const live = useSyncExternalStore(liveSource.subscribe, liveSource.getSnapshot, liveSource.getSnapshot)
  const duration = record.duration

  const seek = useCallback((time: number) => {
    const nextTime = clampPulseTime(time, duration)
    timeRef.current = nextTime
    setSelectedTime(nextTime)
  }, [duration])

  function toggle() {
    if (duration === 0) return

    if (playing) {
      setPlaying(false)
      return
    }

    if (timeRef.current >= duration) seek(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let lastUpdate = performance.now()

    function advance(now: number) {
      const delta = now - lastUpdate

      if (delta >= 90) {
        const nextTime = Math.min(timeRef.current + delta / 1000, duration)
        seek(nextTime)
        lastUpdate = now

        if (nextTime >= duration) {
          setPlaying(false)
          return
        }
      }

      frame = requestAnimationFrame(advance)
    }

    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [duration, playing, seek])

  function replaceRecord(next: PulseRecord) {
    setPlaying(false)
    timeRef.current = 0
    setSelectedTime(0)
    setRecord(next)
  }

  async function importFile(file: File) {
    const request = ++importRequest.current
    setImportFeedback(null)

    try {
      const contents = await file.text().catch(() => {
        throw new Error('Dosya okunamadı. Dosyayı yeniden seçin.')
      })
      if (request !== importRequest.current) return false
      const next = parsePulseFile(file.name, contents)
      replaceRecord(next)

      if (next.gaps.length > 0) {
        setImportFeedback({
          kind: 'warning',
          message: `${next.measurements.length} ölçüm yüklendi. Grafikte ${next.gaps.length} ölçüm boşluğu var.`,
        })
      } else {
        setImportFeedback({ kind: 'success', message: `${next.measurements.length} ölçüm yüklendi.` })
      }

      return true
    } catch (error) {
      if (request !== importRequest.current) return false

      setImportFeedback({
        kind: 'error',
        message: error instanceof Error ? error.message : 'Dosya okunamadı. Dosyayı yeniden seçin.',
      })
      return false
    }
  }

  function resetDemo() {
    importRequest.current += 1
    replaceRecord(demoPulseRecord)
    setImportFeedback(null)
  }

  function clearImportFeedback() {
    setImportFeedback(null)
  }

  const selection = getPulseSelection(record, selectedTime)

  return {
    record,
    selectedTime,
    selectedMeasurement: selection.measurement,
    selectedGap: selection.gap,
    playing,
    seek,
    toggle,
    importFile,
    resetDemo,
    importFeedback,
    clearImportFeedback,
    elapsed: selectedTime,
    duration,
    segments: record.segments,
    live,
  }
}
