'use client'

import React from 'react'
import type { Theme } from '@/lib/theme/themes'

interface Props {
  theme: Theme
}

// refX = tip of the arrow (rightmost point of the marker shape).
// The line endpoint will be placed exactly at refX,refY — so the tip touches the node border.
function ArrowDef({ id, color, type }: { id: string; color: string; type: string }) {
  switch (type) {
    case 'point':
      // Triangle: tip at x=10. refX=10 puts the tip exactly on the line endpoint.
      return (
        <marker id={id} markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill={color} />
        </marker>
      )
    case 'cross':
      return (
        <marker id={id} markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
          <line x1="0" y1="0" x2="10" y2="10" stroke={color} strokeWidth="2" />
          <line x1="10" y1="0" x2="0" y2="10" stroke={color} strokeWidth="2" />
        </marker>
      )
    case 'double-cross':
      return (
        <marker id={id} markerWidth="14" markerHeight="10" refX="12" refY="5" orient="auto">
          <line x1="0" y1="0" x2="6" y2="10" stroke={color} strokeWidth="2" />
          <line x1="6" y1="0" x2="0" y2="10" stroke={color} strokeWidth="2" />
          <line x1="6" y1="0" x2="12" y2="10" stroke={color} strokeWidth="2" />
          <line x1="12" y1="0" x2="6" y2="10" stroke={color} strokeWidth="2" />
        </marker>
      )
    case 'circle':
      // Circle: rightmost edge at x=9 (cx=5, r=4). refX=9 puts that edge on the endpoint.
      return (
        <marker id={id} markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
          <circle cx="5" cy="5" r="4" fill="none" stroke={color} strokeWidth="1.5" />
        </marker>
      )
    case 'double-circle':
      return (
        <marker id={id} markerWidth="14" markerHeight="10" refX="9" refY="5" orient="auto">
          <circle cx="5" cy="5" r="3" fill="none" stroke={color} strokeWidth="1.5" />
          <circle cx="5" cy="5" r="5" fill="none" stroke={color} strokeWidth="1.5" />
        </marker>
      )
    case 'double-point':
      // Two triangles: rightmost tip at x=12. refX=12.
      return (
        <marker id={id} markerWidth="14" markerHeight="7" refX="12" refY="3.5" orient="auto">
          <polygon points="0 0, 6 3.5, 0 7" fill={color} />
          <polygon points="6 0, 12 3.5, 6 7" fill={color} />
        </marker>
      )
    default:
      return null
  }
}

export function ArrowMarkers({ theme }: Props) {
  const types = ['point', 'cross', 'double-cross', 'circle', 'double-circle', 'double-point']
  return (
    <defs>
      {types.map(t => (
        <React.Fragment key={t}>
          <ArrowDef id={`arrow-${t}`} color={theme.edgeStroke} type={t} />
          <ArrowDef id={`arrow-${t}-selected`} color={theme.selectionColor} type={t} />
        </React.Fragment>
      ))}
    </defs>
  )
}
