'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

interface Layer {
  label: string
  detail: string
}

function parseLayers(source: string): Layer[] {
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

export default function LayerScene({ source }: { source: string }) {
  const layers = useMemo(() => parseLayers(source), [source])
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const stops = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (!playing || layers.length < 2) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % layers.length)
    }, 2200)
    return () => window.clearInterval(timer)
  }, [playing, layers.length])

  useEffect(() => {
    const node = stops.current[active]
    const scroller = node?.closest('.learn-scroll') as HTMLElement | null
    if (!node || !scroller) return
    scroller.scrollTo({
      left: node.offsetLeft - scroller.clientWidth / 2 + node.clientWidth / 2,
      behavior: 'smooth',
    })
  }, [active])

  if (!layers.length) return null

  const progress = layers.length === 1 ? 0 : (active / (layers.length - 1)) * 100

  return (
    <div className="learn">
      <div className="flow-bar">
        <span>Follow the request</span>
        <button type="button" className="btn" onClick={() => setPlaying((value) => !value)}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>

      <div className="learn-scroll">
        <div className="learn-rail" style={{ width: `max(100%, ${layers.length * 148}px)` }}>
          <div className="learn-line">
            <div className="learn-line-fill" style={{ width: `${progress}%` }} />
            <span className="learn-packet" style={{ left: `${progress}%` }} />
          </div>
          <div className="learn-stops">
            {layers.map((layer, index) => {
              const state = index === active ? ' on' : index < active ? ' done' : ''
              return (
                <button
                  key={`${layer.label}-${index}`}
                  type="button"
                  ref={(node) => { stops.current[index] = node }}
                  className={`learn-stop${state}`}
                  onClick={() => { setPlaying(false); setActive(index) }}
                >
                  <span className="learn-orb">{index + 1}</span>
                  <b>{layer.label}</b>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="learn-now">
        <span>Step {active + 1} of {layers.length}</span>
        <p>
          <b>{layers[active].label}.</b> {layers[active].detail}
        </p>
      </div>
    </div>
  )
}
