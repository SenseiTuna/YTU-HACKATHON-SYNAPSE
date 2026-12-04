import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createLivePulseSource,
  demoPulseRecord,
  formatPulseTime,
  getNearestPulseTime,
  getPulseSelection,
  parsePulseFile,
  unavailableWatchSource,
} from '../src/pulse/pulseData.ts'

test('synthetic pulse record opens at 72 BPM and spans twelve minutes in three phases', () => {
  assert.equal(demoPulseRecord.source, 'demo')
  assert.equal(demoPulseRecord.duration, 720)
  assert.equal(formatPulseTime(demoPulseRecord.duration), '12:00')
  assert.equal(getPulseSelection(demoPulseRecord, 0).measurement?.bpm, 72)
  assert.deepEqual(demoPulseRecord.phases.map(({ label }) => label), ['Dinlenme', 'Yürüyüş', 'Toparlanma'])
  assert.equal(demoPulseRecord.segments.length, 1)
})

test('CSV sorts measurements, handles UTF-8 BOM and quotes, and consolidates equal timestamps', () => {
  const record = parsePulseFile('nabiz.CSV', [
    '\uFEFF"timestamp","bpm"',
    '"2026-12-04T15:00:10+03:00","82.5"',
    '2026-12-04T12:00:00Z,78',
    '2026-12-04T12:00:10Z,82.5',
    '',
  ].join('\r\n'))

  assert.equal(record.source, 'file')
  assert.equal(record.label, 'Yüklenen kayıt')
  assert.equal(record.duration, 10)
  assert.deepEqual(record.measurements, [
    { source: 'file', timestamp: '2026-12-04T12:00:00.000Z', bpm: 78 },
    { source: 'file', timestamp: '2026-12-04T12:00:10.000Z', bpm: 82.5 },
  ])
  assert.equal(getPulseSelection(record, 5).measurement?.bpm, 78)
})

test('JSON gaps interrupt pulse lookup and keep all original samples', () => {
  const record = parsePulseFile('nabiz.json', JSON.stringify([
    { timestamp: '2026-12-04T12:00:00Z', bpm: 78 },
    { timestamp: '2026-12-04T12:00:05Z', bpm: 82 },
    { timestamp: '2026-12-04T12:00:25Z', bpm: 71 },
  ]))

  assert.deepEqual(record.gaps, [{ start: 5, end: 25 }])
  assert.deepEqual(record.segments.map((segment) => segment.length), [2, 1])
  assert.equal(getPulseSelection(record, 5).measurement?.bpm, 82)
  assert.deepEqual(getPulseSelection(record, 18), { measurement: null, gap: { start: 5, end: 25 } })
  assert.equal(getPulseSelection(record, 25).measurement?.bpm, 71)
  assert.equal(record.measurements.length, 3)
  assert.equal(getNearestPulseTime(record, 24.9, 0.2), 25)
  assert.equal(getNearestPulseTime(record, 18, 0.2), 18)
})

test('invalid imports return the applicable Turkish feedback', () => {
  const invalid = [
    ['pulse.txt', 'timestamp,bpm', /CSV veya JSON/],
    ['pulse.csv', ' ', /Dosya boş/],
    ['pulse.csv', 'timestamp,bpm', /ölçümü bulunamadı/],
    ['pulse.csv', 'time,rate\n2026-12-04T12:00:00Z,78', /başlığı timestamp,bpm/],
    ['pulse.csv', 'timestamp,bpm\n2026-02-30T12:00:00Z,78', /ISO 8601/],
    ['pulse.csv', 'timestamp,bpm\n2026-12-04T12:00:00,78', /ISO 8601/],
    ['pulse.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,', /BPM değeri eksik/],
    ['pulse.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,0', /BPM değeri 1 ile 300/],
    ['pulse.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,78\n2026-12-04T12:00:00Z,82', /çakışan BPM/],
    ['pulse.json', '{', /JSON okunamadı/],
    ['pulse.json', '{}', /ölçüm dizisi/],
    ['pulse.json', '[]', /ölçümü bulunamadı/],
    ['pulse.json', '[{"timestamp":"2026-12-04T12:00:00Z"}]', /BPM değeri eksik/],
    ['pulse.json', '[{"timestamp":"2026-12-04T12:00:00Z","bpm":"78"}]', /BPM değeri 1 ile 300/],
  ] as const

  for (const [filename, contents, feedback] of invalid) {
    assert.throws(() => parsePulseFile(filename, contents), feedback)
  }
})

test('a disconnected watch source retains its timestamped last valid measurement', () => {
  const source = createLivePulseSource()
  const input = { timestamp: '2026-12-04T12:00:00Z', bpm: 78 }
  let changes = 0
  const unsubscribe = source.subscribe(() => { changes += 1 })

  assert.deepEqual(source.getSnapshot(), unavailableWatchSource.getSnapshot())
  source.receive(input)
  assert.equal(source.getSnapshot().lastMeasurement, null)

  source.setConnected(true)
  source.receive(input)
  source.receive({ timestamp: '2026-12-04T11:59:00Z', bpm: 120 })
  source.setConnected(false)
  source.receive({ timestamp: '2026-12-04T12:01:00Z', bpm: 89 })
  unsubscribe()

  assert.equal(changes, 3)
  assert.deepEqual(source.getSnapshot(), {
    connected: false,
    lastMeasurement: { source: 'watch', timestamp: '2026-12-04T12:00:00.000Z', bpm: 78 },
  })
})
