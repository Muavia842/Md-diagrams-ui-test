'use client'

import React from 'react'

interface BorderOption {
  label: string
  width: number
  dash?: number[]
}

const BORDER_OPTIONS: BorderOption[] = [
  { label: 'Thin', width: 1 },
  { label: 'Normal', width: 1.5 },
  { label: 'Thick', width: 3 },
  { label: 'Thin Dashed', width: 1, dash: [4, 4] },
  { label: 'Dashed', width: 1.5, dash: [6, 4] },
  { label: 'Thick Dashed', width: 3, dash: [8, 4] },
]

interface Props {
  width?: number
  dash?: number[]
  onChange: (width: number, dash?: number[]) => void
}

export function BorderPicker({ width, dash, onChange }: Props) {
  return (
    <div className="flex flex-col gap-1 p-2" style={{ minWidth: 160 }}>
      {BORDER_OPTIONS.map(opt => {
        const isActive = opt.width === width && JSON.stringify(opt.dash) === JSON.stringify(dash)
        return (
          <button
            key={opt.label}
            onClick={() => onChange(opt.width, opt.dash)}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              cursor: 'pointer',
              textAlign: 'left',
              background: isActive ? 'var(--accent)' : 'transparent',
              color: isActive ? '#fff' : 'var(--text-primary)',
              border: `1px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <svg width={40} height={10}>
              <line
                x1={0} y1={5} x2={40} y2={5}
                stroke={isActive ? '#fff' : 'var(--text-primary)'}
                strokeWidth={opt.width}
                strokeDasharray={opt.dash?.join(',') ?? 'none'}
              />
            </svg>
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
