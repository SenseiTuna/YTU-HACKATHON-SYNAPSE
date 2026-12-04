export type MeasurementSource = 'demo' | 'file' | 'watch'

export interface Measurement {
  source: MeasurementSource
  timestamp: string
  bpm: number
}

export interface PulsePoint {
  time: number
  measurement: Measurement
}

export interface PulseGap {
  start: number
  end: number
}

export interface PulsePhase {
  label: string
  start: number
  end: number
}

export interface PulseRecord {
  source: 'demo' | 'file'
  label: string
  measurements: Measurement[]
  points: PulsePoint[]
  duration: number
  phases: PulsePhase[]
  gaps: PulseGap[]
  segments: PulsePoint[][]
}

export interface PulseSelection {
  measurement: Measurement | null
  gap: PulseGap | null
}

export interface LivePulseSnapshot {
  connected: boolean
  lastMeasurement: Measurement | null
}

export interface LivePulseSource {
  getSnapshot: () => LivePulseSnapshot
  subscribe: (listener: () => void) => () => void
}

export interface LivePulseController extends LivePulseSource {
  setConnected: (connected: boolean) => void
  receive: (input: Pick<Measurement, 'timestamp' | 'bpm'>) => void
}

const timestampPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?(Z|[+-]\d{2}:?\d{2})$/
const csvRowPattern = /^\s*("(?:[^"]|"")*"|[^",]*?)\s*(?:,\s*("(?:[^"]|"")*"|[^",]*?)\s*)?$/

export function normalizeTimestamp(value: unknown, location: string) {
  const match = typeof value === 'string' ? timestampPattern.exec(value) : null

  if (match && typeof value === 'string') {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const hour = Number(match[4])
    const minute = Number(match[5])
    const second = Number(match[6] ?? 0)
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    const monthLengths = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    const epoch = Date.parse(value.replace(',', '.'))

    if (day > 0 && day <= (monthLengths[month - 1] ?? 0) && hour < 24 && minute < 60 && second < 60 && Number.isFinite(epoch)) {
      return new Date(epoch).toISOString()
    }
  }

  throw new Error(`${location} geçerli bir ISO 8601 zaman damgası içermeli. Örnek: 2026-12-04T12:00:00Z.`)
}

function normalizeBpm(value: unknown, location: string) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`${location} BPM değeri eksik.`)
  }

  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 300) {
    throw new Error(`${location} BPM değeri 1 ile 300 arasında bir sayı olmalı.`)
  }

  return value
}

function normalizeMeasurement(timestamp: unknown, bpm: unknown, source: MeasurementSource, location: string): Measurement {
  return {
    source,
    timestamp: normalizeTimestamp(timestamp, location),
    bpm: normalizeBpm(bpm, location),
  }
}

function csvFields(line: string) {
  const match = csvRowPattern.exec(line)
  if (!match) return null

  return match.slice(1).map((field) => field?.replace(/^"(.*)"$/, '$1').replaceAll('""', '"').trim())
}

function readCsv(text: string) {
  const rows = text
    .split(/\r\n|\n|\r/)
    .map((line, index) => ({ line, location: `CSV satırı ${index + 1}.` }))
    .filter(({ line }) => line.trim() !== '')
  const header = rows.shift()

  if (!header || csvFields(header.line)?.join(',') !== 'timestamp,bpm') {
    throw new Error('CSV dosyasının başlığı timestamp,bpm olmalı.')
  }

  return rows.map(({ line, location }) => {
    const fields = csvFields(line)

    if (!fields) {
      throw new Error(`${location} Her satırda timestamp ve bpm olmak üzere iki sütun olmalı.`)
    }

    const [timestamp, rawBpm] = fields
    const bpm = rawBpm && /^\d+(?:\.\d+)?$/.test(rawBpm) ? Number(rawBpm) : rawBpm
    return normalizeMeasurement(timestamp, bpm, 'file', location)
  })
}

function readJson(text: string) {
  let data: unknown

  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('JSON okunamadı. Dosyanın JSON söz dizimini kontrol edin.')
  }

  if (!Array.isArray(data)) {
    throw new Error('JSON dosyası timestamp ve bpm alanlarını içeren bir ölçüm dizisi olmalı.')
  }

  return data.map((entry: unknown, index) => {
    const location = `JSON öğesi ${index + 1}.`

    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new Error(`${location} Her ölçüm timestamp ve bpm alanlarını içeren bir nesne olmalı.`)
    }

    const { timestamp, bpm } = entry as Partial<Record<'timestamp' | 'bpm', unknown>>
    return normalizeMeasurement(timestamp, bpm, 'file', location)
  })
}

function getGapThreshold(points: PulsePoint[]) {
  if (points.length < 2) return 60

  const intervals = points.slice(1).map((point, index) => point.time - points[index].time)
  intervals.sort((first, second) => first - second)
  const typicalInterval = intervals[Math.floor((intervals.length - 1) / 2)]

  // Use the shorter median for sparse records so one long interruption does not establish the usual interval.
  return Math.min(60, Math.max(10, typicalInterval * 3))
}

function createRecord(source: PulseRecord['source'], measurements: Measurement[], phases: PulsePhase[] = []): PulseRecord {
  const start = Date.parse(measurements[0].timestamp)
  const points = measurements.map((measurement) => ({
    measurement,
    time: (Date.parse(measurement.timestamp) - start) / 1000,
  }))
  const gaps: PulseGap[] = []
  const segments: PulsePoint[][] = [[points[0]]]
  const gapThreshold = getGapThreshold(points)

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]

    if (current.time - previous.time > gapThreshold) {
      gaps.push({ start: previous.time, end: current.time })
      segments.push([current])
    } else {
      segments[segments.length - 1].push(current)
    }
  }

  return {
    source,
    label: source === 'demo' ? 'Örnek kayıt · sentetik' : 'Yüklenen kayıt',
    measurements,
    points,
    duration: points[points.length - 1].time,
    phases,
    gaps,
    segments,
  }
}

export function parsePulseFile(filename: string, contents: string): PulseRecord {
  const extension = filename.toLowerCase().match(/\.(csv|json)$/)?.[1]

  if (!extension) {
    throw new Error('CSV veya JSON uzantılı bir nabız dosyası seçin.')
  }

  const text = contents.replace(/^\uFEFF/, '')

  if (text.trim() === '') {
    throw new Error('Dosya boş. Dosyada en az bir nabız ölçümü olmalı.')
  }

  const measurements = extension === 'csv' ? readCsv(text) : readJson(text)

  if (measurements.length === 0) {
    throw new Error('Dosyada nabız ölçümü bulunamadı.')
  }

  const byTimestamp = new Map<string, Measurement>()

  for (const measurement of measurements) {
    const earlier = byTimestamp.get(measurement.timestamp)

    if (earlier && earlier.bpm !== measurement.bpm) {
      throw new Error(`${measurement.timestamp} zamanında birbiriyle çakışan BPM değerleri var.`)
    }

    byTimestamp.set(measurement.timestamp, measurement)
  }

  const chronological = [...byTimestamp.values()].sort((first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp))
  return createRecord('file', chronological)
}

const demoStart = Date.parse('2026-12-04T12:00:00Z')
const demoAnchors = [
  [0, 72], [36, 75], [66, 70], [102, 74], [132, 72], [162, 76],
  [180, 80], [216, 93], [252, 100], [288, 106], [324, 102], [360, 108],
  [396, 104], [432, 111], [468, 107], [504, 111], [540, 104],
  [576, 91], [612, 84], [648, 81], [684, 76], [720, 74],
]

function buildDemoRecord() {
  const measurements: Measurement[] = []
  let anchorIndex = 0

  for (let time = 0; time <= 720; time += 6) {
    if (time > demoAnchors[anchorIndex + 1][0]) anchorIndex += 1
    const [start, lower] = demoAnchors[anchorIndex]
    const [end, upper] = demoAnchors[anchorIndex + 1]
    const fraction = (time - start) / (end - start)
    const variation = 1.3 * Math.sin(time / 5.3) + 0.7 * Math.sin(time / 12.1)

    measurements.push({
      source: 'demo',
      timestamp: new Date(demoStart + 1000 * time).toISOString(),
      bpm: Math.round(lower + (upper - lower) * fraction + variation),
    })
  }

  return createRecord('demo', measurements, [
    { label: 'Dinlenme', start: 0, end: 180 },
    { label: 'Yürüyüş', start: 180, end: 540 },
    { label: 'Toparlanma', start: 540, end: 720 },
  ])
}

export const demoPulseRecord = buildDemoRecord()

export function clampPulseTime(time: number, duration: number) {
  return Number.isFinite(time) ? Math.max(Math.min(time, duration), 0) : 0
}

function getPointIndexAtTime(points: PulsePoint[], time: number) {
  let left = 0
  let right = points.length - 1

  while (left < right) {
    const midpoint = Math.ceil((left + right) / 2)

    if (points[midpoint].time <= time) {
      left = midpoint
    } else {
      right = midpoint - 1
    }
  }

  return left
}

export function getNearestPulseTime(record: PulseRecord, time: number, tolerance: number) {
  const selectedTime = clampPulseTime(time, record.duration)
  const index = getPointIndexAtTime(record.points, selectedTime)
  const earlierTime = record.points[index].time
  const laterTime = record.points[index + 1]?.time ?? earlierTime
  const earlierDistance = Math.abs(selectedTime - earlierTime)
  const laterDistance = Math.abs(selectedTime - laterTime)
  const nearestTime = earlierDistance <= laterDistance ? earlierTime : laterTime

  return Math.abs(nearestTime - selectedTime) <= tolerance ? nearestTime : selectedTime
}

export function getPulseSelection(record: PulseRecord, time: number): PulseSelection {
  const selectedTime = clampPulseTime(time, record.duration)
  const index = getPointIndexAtTime(record.points, selectedTime)
  const point = record.points[index]

  if (selectedTime > point.time) {
    const gap = record.gaps.find(({ start }) => start === point.time)
    if (gap) return { measurement: null, gap }
  }

  return { measurement: point.measurement, gap: null }
}

export function formatPulseTime(time: number) {
  const total = Math.max(0, Math.floor(time))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const minuteSecond = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  return hours > 0 ? `${String(hours).padStart(2, '0')}:${minuteSecond}` : minuteSecond
}

const measurementTime = new Intl.DateTimeFormat('tr-TR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
  timeZoneName: 'short',
})

export function formatMeasurementTime(timestamp: string) {
  return measurementTime.format(new Date(timestamp))
}

const disconnectedSnapshot: LivePulseSnapshot = { connected: false, lastMeasurement: null }

export const unavailableWatchSource: LivePulseSource = {
  getSnapshot: () => disconnectedSnapshot,
  subscribe: () => () => undefined,
}

export function createLivePulseSource(): LivePulseController {
  let snapshot = disconnectedSnapshot
  const listeners = new Set<() => void>()

  function update(next: LivePulseSnapshot) {
    snapshot = next
    listeners.forEach((listener) => listener())
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setConnected(connected) {
      if (connected !== snapshot.connected) update({ ...snapshot, connected })
    },
    receive({ timestamp, bpm }) {
      if (!snapshot.connected) return
      const measurement = normalizeMeasurement(timestamp, bpm, 'watch', 'Saat ölçümü.')

      if (!snapshot.lastMeasurement || Date.parse(measurement.timestamp) >= Date.parse(snapshot.lastMeasurement.timestamp)) {
        update({ ...snapshot, lastMeasurement: measurement })
      }
    },
  }
}
