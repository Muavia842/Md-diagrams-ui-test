'use client'

import React, { memo } from 'react'
import type { DiagramSubgraph, LayoutNode } from '@/lib/document/types'
import type { Theme } from '@/lib/theme/themes'

interface Props {
  subgraph: DiagramSubgraph
  layout: LayoutNode
  theme: Theme
  selected?: boolean
  dimmed?: boolean
  collapsed?: boolean
}

export const SubgraphContainer = memo(function SubgraphContainer({ subgraph, layout, theme, selected, dimmed, collapsed }: Props) {
  const fill = subgraph.style.background ?? theme.subgraphFill
  const stroke = selected ? theme.selectionColor : (subgraph.style.borderColor ?? theme.subgraphStroke)
  const strokeDasharray = collapsed ? '6,3' : (subgraph.style.borderDash?.join(','))
  const opacity = dimmed ? 0.2 : 1
  const { x, y, width, height } = layout

  if (collapsed) {
    // Collapsed: render as a compact pill-shaped box with a ▶ indicator
    const rx = 8
    return (
      <g data-subgraph-id={subgraph.id} style={{ opacity }}>
        <rect
          x={x - width / 2}
          y={y - height / 2}
          width={width}
          height={height}
          rx={rx}
          fill={fill}
          stroke={stroke}
          strokeWidth={selected ? 2.5 : 1.5}
          strokeDasharray={strokeDasharray}
          style={{ pointerEvents: 'none' }}
        />
        {/* Collapse indicator triangle */}
        <text
          x={x - width / 2 + 10}
          y={y + 1}
          fontSize={11}
          dominantBaseline="middle"
          fill={stroke}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          ▶
        </text>
        {/* Label */}
        <text
          x={x - width / 2 + 24}
          y={y + 1}
          fontSize={12}
          fontWeight="600"
          dominantBaseline="middle"
          fill={theme.subgraphText}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {subgraph.label}
        </text>
      </g>
    )
  }

  // Expanded: normal subgraph box
  return (
    <g data-subgraph-id={subgraph.id} style={{ opacity }}>
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={6}
        fill={fill}
        stroke={stroke}
        strokeWidth={selected ? 2.5 : 1.5}
        strokeDasharray={strokeDasharray}
        style={{ pointerEvents: 'none' }}
      />
      <text
        x={x - width / 2 + 10}
        y={y - height / 2 + 18}
        fontSize={12}
        fontWeight="600"
        fill={theme.subgraphText}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {subgraph.label}
      </text>
    </g>
  )
})
