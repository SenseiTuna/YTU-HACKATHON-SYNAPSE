import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { formatPulseTime, getNearestPulseTime, getPulseSelection } from './pulseData.ts'
import type { PulsePoint, PulseRecord } from './pulseData.ts'
import './pulseChart.css'

interface PulseChartProps {
  record: PulseRecord
  selectedTime: number
  onSeek: (seconds: number) => void
}

const chartHeight = 192
const plotTop = 20
const plotBottom = chartHeight - 34
const plotLeft = 36
const plotRightMargin = 20
const timeSteps = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 60, 120, 180, 240, 300, 360, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400]
const numberFormat = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 })

function niceStep(rawStep: number) {
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const normalized = rawStep / magnitude
  const multiple = [1, 2, 2.5, 5, 10].find((candidate) => candidate >= normalized) ?? 10
  return magnitude * multiple
}

function getTimeTicks(duration: number, width: number) {
  const maxTicks = Math.max(2, Math.floor(width / 78))
  const interval = duration / (maxTicks - 1)
  const step = timeSteps.find((candidate) => candidate >= interval) ?? niceStep(interval)
  const ticks = [0]

  for (let time = step; time < duration - step * 0.42; time += step) {
    ticks.push(time)
  }

  if (duration > 0) ticks.push(duration)
  return ticks
}

function getSegmentPath(segment: PulsePoint[], x: (time: number) => number, y: (bpm: number) => number) {
  const first = segment[0]
  let line = `M ${x(first.time)} ${y(first.measurement.bpm)}`

  for (const point of segment.slice(1)) {
    line += ` H ${x(point.time)} V ${y(point.measurement.bpm)}`
  }

  const last = segment[segment.length - 1]
  const area = `${line} L ${x(last.time)} ${plotBottom} H ${x(first.time)} Z`
  return { first, line, area }
}

function getLayout(record: PulseRecord, width: number) {
  let low = Number.POSITIVE_INFINITY
  let high = Number.NEGATIVE_INFINITY

  for (const { bpm } of record.measurements) {
    low = Math.min(bpm, low)
    high = Math.max(bpm, high)
  }

  const padding = Math.max(3, (high - low) * 0.08)
  const step = niceStep((high - low + 2 * padding) / 4)
  const min = Math.max(0, Math.floor((low - padding) / step) * step)
  const max = Math.ceil((high + padding) / step) * step
  const plotWidth = Math.max(1, width - plotLeft - plotRightMargin)
  const timeScale = record.duration || 1
  const x = (time: number) => plotLeft + (time / timeScale) * plotWidth
  const y = (bpm: number) => plotBottom - ((bpm - min) / (max - min)) * (plotBottom - plotTop)
  const bpmTicks = []

  for (let bpm = min; bpm <= max + step * 0.01; bpm += step) {
    bpmTicks.push(bpm)
  }

  return {
    x,
    y,
    right: plotLeft + plotWidth,
    bpmTicks,
    timeTicks: getTimeTicks(record.duration, plotWidth),
    segments: record.segments.map((segment) => getSegmentPath(segment, x, y)),
  }
}

export function PulseChart({ record, selectedTime, onSeek }: PulseChartProps) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(560)
  const gradientId = useId()
  const layout = useMemo(() => getLayout(record, width), [record, width])
  const selection = getPulseSelection(record, selectedTime)
  const markerX = layout.x(selectedTime)
  const selectionBpm = selection.measurement?.bpm
  const duration = record.duration
  const hasDuration = duration > 0
  const durationInSeconds = duration < 60
  const elapsedLabel = durationInSeconds
    ? `${numberFormat.format(selectedTime)} saniye`
    : formatPulseTime(selectedTime)

  useEffect(() => {
    const element = container.current
    if (!element) return

    setWidth(Math.max(100, element.getBoundingClientRect().width))

    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(100, entry.contentRect.width))
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function seekFromPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const secondsPerPixel = duration / bounds.width
    const requested = (event.clientX - bounds.left) * secondsPerPixel
    onSeek(getNearestPulseTime(record, requested, 5 * secondsPerPixel))
  }

  function startScrubbing(event: PointerEvent<HTMLDivElement>) {
    if (!hasDuration || !event.isPrimary || event.button !== 0) return
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    seekFromPointer(event)
  }

  function moveScrubber(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event)
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = Math.min(duration / 10, Math.max(1, Math.round(duration / 120)))
    const times: Record<string, number> = {
      ArrowLeft: selectedTime - step,
      ArrowDown: selectedTime - step,
      ArrowRight: selectedTime + step,
      ArrowUp: selectedTime + step,
      PageDown: selectedTime - step * 10,
      PageUp: selectedTime + step * 10,
      Home: 0,
      End: duration,
    }

    if (!hasDuration || !Object.hasOwn(times, event.key)) return
    event.preventDefault()
    onSeek(getNearestPulseTime(record, times[event.key], step * 0.45))
  }

  return (
    <div className="pulse-chart" ref={container}>
      <svg className="pulse-chart__plot" viewBox={`0 0 ${width} ${chartHeight}`} width="100%" height={chartHeight} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--chart-trace)" stopOpacity="0.25" />
            <stop offset="1" stopColor="var(--chart-trace)" stopOpacity="0.025" />
          </linearGradient>
        </defs>

        <text className="pulse-chart__unit" x="0" y="9">BPM</text>
        {layout.bpmTicks.map((bpm) => (
          <g key={bpm}>
            <line className="pulse-chart__gridline" x1={plotLeft} x2={layout.right} y1={layout.y(bpm)} y2={layout.y(bpm)} />
            <text className="pulse-chart__tick" x={plotLeft - 10} y={layout.y(bpm)} textAnchor="end" dominantBaseline="middle">
              {numberFormat.format(bpm)}
            </text>
          </g>
        ))}

        {layout.segments.map(({ first, line, area }) => (
          <g key={first.measurement.timestamp}>
            <path d={area} fill={`url(#${gradientId})`} />
            <path className="pulse-chart__trace" d={line} />
            <circle className="pulse-chart__point" cx={layout.x(first.time)} cy={layout.y(first.measurement.bpm)} r="2.5" />
          </g>
        ))}

        <line className="pulse-chart__cursor" x1={markerX} x2={markerX} y1={plotTop} y2={plotBottom} />
        {record.phases.map((phase, index) => (
          <line key={phase.start} className={`pulse-chart__phase phase-${index}`} x1={layout.x(phase.start)}
            x2={layout.x(phase.end)} y1={plotBottom + 3} y2={plotBottom + 3} />
        ))}
        {selectionBpm !== undefined && (
          <circle className="pulse-chart__selection" cx={markerX} cy={layout.y(selectionBpm)} r="5" />
        )}

        {layout.timeTicks.map((time) => (
          <text className="pulse-chart__tick" x={layout.x(time)} y={plotBottom + 17} textAnchor="middle" key={time}>
            {durationInSeconds ? numberFormat.format(time) : formatPulseTime(time)}
          </text>
        ))}
        <text className="pulse-chart__unit" x={layout.right} y={chartHeight - 1} textAnchor="end">
          {durationInSeconds ? 'saniye' : 'dakika'}
        </text>
      </svg>

      <div
        className="pulse-chart__scrubber"
        role="slider"
        tabIndex={hasDuration ? 0 : -1}
        aria-label="Nabız grafiğinde zaman seç"
        aria-disabled={!hasDuration}
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={selectedTime}
        aria-valuetext={`${elapsedLabel}, ${selectionBpm === undefined ? 'ölçüm yok' : `${numberFormat.format(selectionBpm)} BPM`}`}
        style={{ left: plotLeft, right: plotRightMargin, top: plotTop, bottom: chartHeight - plotBottom }}
        onPointerDown={startScrubbing}
        onPointerMove={moveScrubber}
        onKeyDown={handleKeys}
      />
    </div>
  )
}
