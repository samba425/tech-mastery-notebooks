'use client'

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'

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
  const [spin, setSpin] = useState(true)
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null)
  const [rotation, setRotation] = useState({ x: -18, y: -28 })

  useEffect(() => {
    if (!spin || layers.length < 2) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % layers.length)
    }, 1800)
    return () => window.clearInterval(timer)
  }, [spin, layers.length])

  if (!layers.length) return null

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, rx: rotation.x, ry: rotation.y }
    setSpin(false)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    setRotation({
      x: drag.current.rx + (event.clientY - drag.current.y) * 0.35,
      y: drag.current.ry + (event.clientX - drag.current.x) * 0.45,
    })
  }

  return (
    <div className="scene">
      <div className="flow-bar">
        <span>3D stack — drag to turn it</span>
        <button type="button" className="btn" onClick={() => setSpin((value) => !value)}>
          {spin ? 'Pause' : 'Play'}
        </button>
      </div>
      <div
        className="scene-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => { drag.current = null }}
      >
        <div
          className="scene-rig"
          style={{ transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)` }}
        >
          {layers.map((layer, index) => (
            <button
              key={`${layer.label}-${index}`}
              type="button"
              className={`scene-layer${index === active ? ' on' : ''}`}
              style={{ transform: `translateZ(${index * 28 - ((layers.length - 1) * 14)}px)` }}
              onClick={() => { setSpin(false); setActive(index) }}
            >
              <b>{index + 1}. {layer.label}</b>
            </button>
          ))}
        </div>
      </div>
      <p className="scene-caption">
        <b>{layers[active].label}.</b> {layers[active].detail}
      </p>
    </div>
  )
}
