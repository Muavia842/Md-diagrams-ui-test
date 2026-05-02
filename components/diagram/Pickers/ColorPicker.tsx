'use client'

import React, { useState } from 'react'
import { HexColorPicker } from 'react-colorful'

const PRESET_COLORS = [
  '#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed',
  '#0891b2', '#db2777', '#65a30d', '#ea580c', '#6b7280',
  '#1e3a5f', '#dbeafe', '#ffffff', '#000000', '#f8f9fa',
]

interface Props {
  value?: string
  onChange: (color: string) => void
  label?: string
}

export function ColorPicker({ value, onChange, label }: Props) {
  const [recent, setRecent] = useState<string[]>([])

  const handleChange = (color: string) => {
    onChange(color)
    setRecent(prev => [color, ...prev.filter(c => c !== color)].slice(0, 8))
  }

  return (
    <div className="p-2 space-y-2" style={{ minWidth: 220 }}>
      {label && <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</div>}
      <HexColorPicker color={value ?? '#2563eb'} onChange={handleChange} style={{ width: '100%', height: 140 }} />
      <div className="flex flex-wrap gap-1 pt-1">
        {PRESET_COLORS.map(c => (
          <button
            key={c}
            onClick={() => handleChange(c)}
            title={c}
            style={{
              width: 18, height: 18, borderRadius: 3,
              background: c,
              border: value === c ? '2px solid var(--accent)' : '1px solid var(--border-color)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          />
        ))}
      </div>
      {recent.length > 0 && (
        <div>
          <div className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Recent</div>
          <div className="flex flex-wrap gap-1">
            {recent.map((c, i) => (
              <button
                key={i}
                onClick={() => handleChange(c)}
                title={c}
                style={{
                  width: 18, height: 18, borderRadius: 3,
                  background: c,
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
