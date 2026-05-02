'use client'

import React, { memo } from 'react'
import { line, curveBasis } from 'd3-shape'
import type { DiagramEdge } from '@/lib/document/types'
import type { Theme } from '@/lib/theme/themes'

// curveBasis-based path generator for the main edge body
const curveGenerator = line<{ x: number; y: number }>()
  .x(d => d.x)
  .y(d => d.y)
  .curve(curveBasis)

// Arrow tip length in px (how far back from the endpoint the shaft starts)
const ARROW_TIP_LEN = 10

interface Props {
  edge: DiagramEdge
  waypoints: { x: number; y: number }[]
  theme: Theme
  selected?: boolean
  dimmed?: boolean
  animated?: boolean
  index: number
}

export const EdgePath = memo(function EdgePath({ edge, waypoints, theme, selected, dimmed, animated, index }: Props) {
  if (waypoints.length < 2) return null

  const hasArrow = edge.style.arrowType !== 'none'

  // Duplicate endpoints so curveBasis passes exactly through them
  const anchored = [waypoints[0], ...waypoints, waypoints[waypoints.length - 1]]

  // When there's an arrow, pull the last waypoint back by ARROW_TIP_LEN so the
  // curved body stops just before the node border — the arrowhead covers the gap.
  // This prevents the curve from overlapping the arrowhead and hiding it under the node.
  let bodyAnchored = anchored
  if (hasArrow && anchored.length >= 2) {
    const last = anchored[anchored.length - 1]
    const prev = anchored[anchored.length - 2]
    const dx = last.x - prev.x
    const dy = last.y - prev.y
    const len = Math.sqrt(dx * dx + dy * dy)
    if (len > ARROW_TIP_LEN) {
      const ratio = (len - ARROW_TIP_LEN) / len
      const shortenedLast = { x: prev.x + dx * ratio, y: prev.y + dy * ratio }
      bodyAnchored = [...anchored.slice(0, -1), shortenedLast]
    }
  }

  const d = curveGenerator(bodyAnchored)
  if (!d) return null

  const stroke = edge.style.color ?? theme.edgeStroke
  const strokeColor = selected ? theme.selectionColor : stroke
  const strokeWidth = selected ? (edge.style.thickness ?? 1.5) + 1.5 : (edge.style.thickness ?? 1.5)
  const dashArray = edge.style.dash?.join(',') ?? undefined
  const opacity = dimmed ? 0.2 : 1

  const animationStyle = animated
    ? { animation: `fadeInEdge 0.3s ease ${index * 40}ms forwards`, opacity: 0 }
    : { opacity }

  const markerEnd = hasArrow
    ? `url(#arrow-${edge.style.arrowType}${selected ? '-selected' : ''})`
    : undefined

  // Arrow tip: a short straight line from (penultimate point toward last) to (last waypoint).
  // Rendered separately so it's always a straight line pointing exactly at the node border.
  const last = waypoints[waypoints.length - 1]
  const secondLast = waypoints[waypoints.length - 2]
  const adx = last.x - secondLast.x
  const ady = last.y - secondLast.y
  const alen = Math.sqrt(adx * adx + ady * ady)
  const arrowShaftStart = alen > ARROW_TIP_LEN
    ? { x: last.x - (adx / alen) * ARROW_TIP_LEN, y: last.y - (ady / alen) * ARROW_TIP_LEN }
    : secondLast

  return (
    <g style={animationStyle}>
      {/* Invisible thick hit area */}
      <path
        d={d}
        stroke="transparent"
        strokeWidth={16}
        fill="none"
        style={{ pointerEvents: 'none' }}
      />
      {/* Main curved body */}
      <path
        d={d}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={dashArray}
        fill="none"
        style={{ pointerEvents: 'none' }}
      />
      {/* Arrow tip as a straight line — ensures the arrowhead sits precisely on the node border */}
      {hasArrow && (
        <line
          x1={arrowShaftStart.x}
          y1={arrowShaftStart.y}
          x2={last.x}
          y2={last.y}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={undefined}
          markerEnd={markerEnd}
          style={{ pointerEvents: 'none' }}
        />
      )}
      {edge.label && (
        <EdgeLabel waypoints={waypoints} label={edge.label} theme={theme} selected={selected} />
      )}
    </g>
  )
})

function EdgeLabel({ waypoints, label, theme, selected }: {
  waypoints: { x: number; y: number }[]
  label: string
  theme: Theme
  selected?: boolean
}) {
  const mid = Math.floor(waypoints.length / 2)
  const p = waypoints[mid] ?? waypoints[0]
  const approxW = label.length * 6.5 + 8
  const labelH = 16
  return (
    <g style={{ pointerEvents: 'none', userSelect: 'none' }}>
      <rect
        x={p.x - approxW / 2}
        y={p.y - labelH / 2 - 1}
        width={approxW}
        height={labelH}
        fill={theme.background}
        opacity={0.85}
        rx={2}
      />
      <text
        x={p.x}
        y={p.y}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={11}
        fontFamily="'trebuchet ms', verdana, arial, sans-serif"
        fill={selected ? theme.selectionColor : theme.edgeText}
      >
        {label}
      </text>
    </g>
  )
}
