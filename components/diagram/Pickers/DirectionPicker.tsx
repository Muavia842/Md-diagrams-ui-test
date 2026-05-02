'use client'

import React from 'react'
import type { DiagramDirection } from '@/lib/document/types'

const DIRECTIONS: Array<{ value: DiagramDirection; label: string; icon: string }> = [
  { value: 'TD', label: 'Top→Down', icon: '↓' },
  { value: 'LR', label: 'Left→Right', icon: '→' },
  { value: 'BT', label: 'Bottom→Top', icon: '↑' },
  { value: 'RL', label: 'Right→Left', icon: '←' },
]

interface Props {
  value: DiagramDirection
  onChange: (dir: DiagramDirection) => void
}

export function DirectionPicker({ value, onChange }: Props) {
  return (
    <div className="flex gap-1">
      {DIRECTIONS.map(d => (
        <button
          key={d.value}
          onClick={() => onChange(d.value)}
          title={d.label}
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            fontSize: 13,
            cursor: 'pointer',
            background: value === d.value ? 'var(--accent)' : 'var(--bg-header)',
            color: value === d.value ? '#fff' : 'var(--text-secondary)',
            border: `1px solid ${value === d.value ? 'var(--accent)' : 'var(--border-color)'}`,
            fontWeight: value === d.value ? 600 : 400,
          }}
        >
          {d.icon} {d.value}
        </button>
      ))}
    </div>
  )
}
