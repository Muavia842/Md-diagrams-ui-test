'use client'

import React from 'react'
import type { NodeShape } from '@/lib/document/types'

const SHAPES: Array<{ value: NodeShape; label: string; preview: string }> = [
  { value: 'rectangle', label: 'Rectangle', preview: '▭' },
  { value: 'rounded-rectangle', label: 'Rounded', preview: '▢' },
  { value: 'stadium', label: 'Stadium', preview: '⬭' },
  { value: 'circle', label: 'Circle', preview: '○' },
  { value: 'double-circle', label: 'Dbl Circle', preview: '◎' },
  { value: 'diamond', label: 'Diamond', preview: '◇' },
  { value: 'hexagon', label: 'Hexagon', preview: '⬡' },
  { value: 'parallelogram', label: 'Parallelogram', preview: '▱' },
  { value: 'cylinder', label: 'Cylinder', preview: '⏱' },
  { value: 'subroutine', label: 'Subroutine', preview: '⊡' },
  { value: 'asymmetric', label: 'Asymmetric', preview: '▷' },
  { value: 'trapezoid', label: 'Trapezoid', preview: '⏢' },
]

interface Props {
  value?: NodeShape
  onChange: (shape: NodeShape) => void
}

export function ShapePicker({ value, onChange }: Props) {
  return (
    <div className="grid gap-1 p-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)', minWidth: 200 }}>
      {SHAPES.map(s => (
        <button
          key={s.value}
          onClick={() => onChange(s.value)}
          title={s.label}
          style={{
            padding: '6px 4px',
            borderRadius: 6,
            fontSize: 11,
            cursor: 'pointer',
            background: value === s.value ? 'var(--accent)' : 'transparent',
            color: value === s.value ? '#fff' : 'var(--text-primary)',
            border: `1px solid ${value === s.value ? 'var(--accent)' : 'var(--border-color)'}`,
            display: 'flex',
            flexDirection: 'column' as const,
            alignItems: 'center',
            gap: 2,
          }}
        >
          <span style={{ fontSize: 16 }}>{s.preview}</span>
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  )
}
