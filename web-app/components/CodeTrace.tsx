'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

type Value = string | number | boolean | null

interface TraceStep {
  line: number
  note: string
  ptr?: Record<string, number>
  range?: [number, number]
  mark?: number[]
  skip?: number[]
  vars?: Record<string, Value>
}

interface Trace {
  title?: string
  input?: { name: string; items: Value[] }
  code: string[]
  steps: TraceStep[]
}

const POINTER_COLORS = ['var(--blue)', 'var(--green)', '#d97706', '#9333ea']

function parseTrace(source: string): Trace | null {
  try {
    const trace = JSON.parse(source) as Trace
    if (!Array.isArray(trace.code) || !Array.isArray(trace.steps) || !trace.steps.length) return null
    return trace
  } catch {
    return null
  }
}

function show(value: Value): string {
  if (value === null) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  return String(value)
}

export default function CodeTrace({ source }: { source: string }) {
  const trace = useMemo(() => parseTrace(source), [source])
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [centers, setCenters] = useState<number[]>([])
  const root = useRef<HTMLDivElement>(null)
  const cells = useRef<Array<HTMLSpanElement | null>>([])
  const started = useRef(false)

  const total = trace?.steps.length ?? 0
  const items = trace?.input?.items

  useEffect(() => {
    const node = root.current
    if (!node || !total) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true
          setPlaying(true)
        }
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [total])

  useEffect(() => {
    if (!playing) return
    if (step >= total - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setStep((current) => current + 1), 2600)
    return () => window.clearTimeout(timer)
  }, [playing, step, total])

  useEffect(() => {
    if (!items) return
    const measure = () =>
      setCenters(cells.current.slice(0, items.length).map((cell) => (cell ? cell.offsetLeft + cell.offsetWidth / 2 : 0)))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [items])

  const vars = useMemo(() => {
    if (!trace) return { now: {}, changed: new Set<string>() }
    const now: Record<string, Value> = {}
    let changed = new Set<string>()
    trace.steps.slice(0, step + 1).forEach((entry) => {
      changed = new Set<string>()
      Object.entries(entry.vars ?? {}).forEach(([key, value]) => {
        if (now[key] !== value) changed.add(key)
        now[key] = value
      })
    })
    return { now, changed }
  }, [trace, step])

  if (!trace) return <pre>{source}</pre>

  const current = trace.steps[step]
  const pointers = Object.entries(current.ptr ?? {})
  const atEnd = step === total - 1

  const go = (next: number) => {
    setPlaying(false)
    setStep(Math.max(0, Math.min(total - 1, next)))
  }

  const togglePlay = () => {
    if (atEnd) {
      setStep(0)
      setPlaying(true)
      return
    }
    setPlaying((value) => !value)
  }

  const cellState = (index: number) => {
    const classes = ['trace-cell']
    if (current.range && index >= current.range[0] && index <= current.range[1]) classes.push('in')
    if (current.mark?.includes(index)) classes.push('ok')
    if (current.skip?.includes(index)) classes.push('bad')
    if (pointers.some(([, at]) => at === index)) classes.push('at')
    return classes.join(' ')
  }

  const stackRow = new Map<number, number>()

  return (
    <div className="trace" ref={root}>
      <div className="trace-bar">
        <b>{trace.title ?? 'Trace'}</b>
        <div className="trace-controls">
          <button type="button" className="btn" onClick={() => go(step - 1)} disabled={step === 0}>
            Prev
          </button>
          <button type="button" className={`btn${playing ? ' on' : ''}`} onClick={togglePlay}>
            {playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}
          </button>
          <button type="button" className="btn" onClick={() => go(step + 1)} disabled={atEnd}>
            Next
          </button>
        </div>
      </div>

      <div className="trace-progress" aria-hidden>
        {trace.steps.map((_, index) => (
          <button
            key={index}
            type="button"
            tabIndex={-1}
            className={index === step ? 'on' : index < step ? 'done' : ''}
            onClick={() => go(index)}
          />
        ))}
      </div>

      <div className="trace-body">
        <div className="trace-code">
          {trace.code.map((text, index) => (
            <div key={index} className={index + 1 === current.line ? 'on' : ''}>
              <span className="trace-ln">{index + 1}</span>
              <code>{text || ' '}</code>
            </div>
          ))}
        </div>

        <div className="trace-state">
          {items && (
            <div className="trace-input">
              <span className="trace-label">{trace.input?.name}</span>
              <div className="trace-scroll">
                <div className="trace-track" style={{ paddingBottom: pointers.length ? 26 + 18 * Math.max(0, pointers.length - 1) : 4 }}>
                  <div className="trace-cells">
                    {items.map((item, index) => (
                      <span key={index} ref={(node) => { cells.current[index] = node }} className={cellState(index)}>
                        <small>{index}</small>
                        {show(item)}
                      </span>
                    ))}
                  </div>
                  {pointers.map(([name, at], order) => {
                    const row = stackRow.get(at) ?? 0
                    stackRow.set(at, row + 1)
                    return (
                      <span
                        key={name}
                        className="trace-ptr"
                        style={{
                          left: centers[at] ?? 0,
                          top: `calc(100% - ${26 + 18 * Math.max(0, pointers.length - 1)}px + ${row * 18}px)`,
                          color: POINTER_COLORS[order % POINTER_COLORS.length],
                        }}
                      >
                        ▲ {name}
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="trace-vars">
            <span className="trace-label">Variables</span>
            {Object.keys(vars.now).length ? (
              <dl>
                {Object.entries(vars.now).map(([key, value]) => (
                  <div key={vars.changed.has(key) ? `${key}-${step}` : key} className={vars.changed.has(key) ? 'chg' : ''}>
                    <dt>{key}</dt>
                    <dd>{show(value)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="trace-empty">Nothing assigned yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="trace-note" aria-live="polite">
        <span>
          Step {step + 1} of {total} · line {current.line}
        </span>
        <div key={step} className="trace-text">{current.note}</div>
      </div>
    </div>
  )
}
