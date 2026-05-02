'use client'

import React from 'react'

type Pattern = 'none' | 'dots' | 'grid' | 'cross' | 'graph'

interface Props {
  pattern: Pattern
  opacity: number
  onChange: (pattern: Pattern, opacity: number) => void
}

const PATTERNS: Array<{ value: Pattern; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'dots', label: 'Dots' },
  { value: 'grid', label: 'Grid' },
  { value: 'cross', label: 'Cross' },
  { value: 'graph', label: 'Graph' },
]

export function PatternSelector({ pattern, opacity, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      {PATTERNS.map(p => (
        <button
          key={p.value}
          onClick={() => onChange(p.value, opacity)}
          title={p.label}
          style={{
            padding: '3px 8px',
            borderRadius: 6,
            fontSize: 11,
            cursor: 'pointer',
            background: pattern === p.value ? 'var(--accent)' : 'var(--bg-header)',
            color: pattern === p.value ? '#fff' : 'var(--text-secondary)',
            border: `1px solid ${pattern === p.value ? 'var(--accent)' : 'var(--border-color)'}`,
          }}
        >
          {p.label}
        </button>
      ))}
      <input
        type="range" min={10} max={100} value={opacity}
        onChange={e => onChange(pattern, Number(e.target.value))}
        style={{ width: 60 }}
        title={`Opacity: ${opacity}%`}
      />
    </div>
  )
}
