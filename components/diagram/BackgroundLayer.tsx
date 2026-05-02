'use client'

import React, { memo } from 'react'

type Pattern = 'none' | 'dots' | 'grid' | 'cross' | 'graph'
type Density = 'fine' | 'medium' | 'coarse'

interface Props {
  width: number
  height: number
  pattern: Pattern
  density: Density
  opacity: number
  isDark?: boolean
}

function getSpacing(density: Density) {
  return density === 'fine' ? 16 : density === 'medium' ? 24 : 40
}

export const BackgroundLayer = memo(function BackgroundLayer({ width, height, pattern, density, opacity, isDark }: Props) {
  const spacing = getSpacing(density)
  const color = isDark ? `rgba(255,255,255,${opacity / 100 * 0.25})` : `rgba(0,0,0,${opacity / 100 * 0.18})`

  if (pattern === 'none') return null

  const patternId = `bg-pattern-${pattern}-${density}`

  let patternContent: React.ReactNode
  switch (pattern) {
    case 'dots':
      patternContent = <circle cx={spacing / 2} cy={spacing / 2} r={1.2} fill={color} />
      break
    case 'grid':
      patternContent = (
        <>
          <line x1={0} y1={0} x2={spacing} y2={0} stroke={color} strokeWidth={0.8} />
          <line x1={0} y1={0} x2={0} y2={spacing} stroke={color} strokeWidth={0.8} />
        </>
      )
      break
    case 'cross':
      patternContent = (
        <>
          <line x1={spacing / 2 - 4} y1={spacing / 2} x2={spacing / 2 + 4} y2={spacing / 2} stroke={color} strokeWidth={1} />
          <line x1={spacing / 2} y1={spacing / 2 - 4} x2={spacing / 2} y2={spacing / 2 + 4} stroke={color} strokeWidth={1} />
        </>
      )
      break
    case 'graph':
      patternContent = (
        <>
          <circle cx={spacing / 2} cy={spacing / 2} r={1.5} fill={color} />
          <line x1={0} y1={spacing / 2} x2={spacing} y2={spacing / 2} stroke={color} strokeWidth={0.4} />
          <line x1={spacing / 2} y1={0} x2={spacing / 2} y2={spacing} stroke={color} strokeWidth={0.4} />
        </>
      )
      break
  }

  return (
    <svg
      width={width}
      height={height}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
    >
      <defs>
        <pattern id={patternId} x={0} y={0} width={spacing} height={spacing} patternUnits="userSpaceOnUse">
          {patternContent}
        </pattern>
      </defs>
      <rect width={width} height={height} fill={`url(#${patternId})`} />
    </svg>
  )
})
