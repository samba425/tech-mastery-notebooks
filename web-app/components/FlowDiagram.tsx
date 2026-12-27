'use client'

import { useEffect, useMemo, useState } from 'react'

interface Step {
  label: string
  detail: string
}

function parseFlow(source: string): Step[] {
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split('|')
      return {
        label: label.trim(),
        detail: rest.join('|').trim() || label.trim(),
      }
    })
}

export default function FlowDiagram({ source }: { source: string }) {
  const steps = useMemo(() => parseFlow(source), [source])
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing || steps.length < 2) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % steps.length)
    }, 1600)
    return () => window.clearInterval(timer)
  }, [playing, steps.length])

  if (!steps.length) return null

  return (
    <div className="flow">
      <div className="flow-bar">
        <span>Request flow</span>
        <button type="button" className="btn" onClick={() => setPlaying((value) => !value)}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <ol>
        {steps.map((step, index) => (
          <li key={`${step.label}-${index}`} className={index === active ? 'on' : index < active ? 'done' : ''}>
            <button type="button" onClick={() => { setPlaying(false); setActive(index) }}>
              <span className="flow-n">{index + 1}</span>
              <span>
                <b>{step.label}</b>
                <span>{step.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
