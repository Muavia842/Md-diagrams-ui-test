'use client'

import React, { memo } from 'react'
import type { DiagramNode, LayoutNode } from '@/lib/document/types'
import type { Theme } from '@/lib/theme/themes'

interface NodeProps {
  node: DiagramNode
  layout: LayoutNode
  theme: Theme
  selected?: boolean
  dimmed?: boolean
  animated?: boolean
  index?: number
}

function getBorderProps(node: DiagramNode, theme: Theme, selected: boolean) {
  const stroke = selected ? theme.selectionColor : (node.style.borderColor ?? theme.nodeStroke)
  const strokeWidth = selected ? 2.5 : (node.style.borderWidth ?? 1)
  const strokeDasharray = node.style.borderDash?.join(',')
  return { stroke, strokeWidth, strokeDasharray }
}

// Mermaid uses trebuchet ms, 14px, for node labels
function NodeText({ x, y, label, fill }: { x: number; y: number; label: string; fill: string }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="middle"
      fontSize={14}
      fontFamily="'trebuchet ms', verdana, arial, sans-serif"
      fill={fill}
      style={{ pointerEvents: 'none', userSelect: 'none' }}
    >
      {label}
    </text>
  )
}

export const NodeShape = memo(function NodeShape({
  node, layout, theme, selected, dimmed, animated, index = 0
}: NodeProps) {
  const fill = node.style.background ?? theme.nodeFill
  const textFill = node.style.textColor ?? theme.nodeText
  const { stroke, strokeWidth, strokeDasharray } = getBorderProps(node, theme, !!selected)
  const opacity = dimmed ? 0.25 : 1
  const { x, y, width, height } = layout
  const hw = width / 2
  const hh = height / 2

  const animStyle = animated
    ? { animation: `fadeInNode 0.25s ease ${index * 30}ms forwards`, opacity: 0 }
    : { opacity }

  const sharedStroke = { stroke, strokeWidth, strokeDasharray }

  const shapeEl = (() => {
    switch (node.shape) {

      case 'rectangle':
      default:
        return (
          <>
            <rect x={x - hw} y={y - hh} width={width} height={height}
              rx={0} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )

      case 'rounded-rectangle':
        return (
          <>
            <rect x={x - hw} y={y - hh} width={width} height={height}
              rx={5} ry={5} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )

      case 'stadium': {
        const r = hh
        return (
          <>
            <rect x={x - hw} y={y - hh} width={width} height={height}
              rx={r} ry={r} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'circle': {
        const r = Math.min(hw, hh)
        return (
          <>
            <circle cx={x} cy={y} r={r} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'double-circle': {
        const r = Math.min(hw, hh)
        return (
          <>
            <circle cx={x} cy={y} r={r} fill={fill} {...sharedStroke} />
            <circle cx={x} cy={y} r={r - 6} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'diamond': {
        // Mermaid draws diamond as rotated rect: top, right, bottom, left
        const pts = `${x},${y - hh} ${x + hw},${y} ${x},${y + hh} ${x - hw},${y}`
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'hexagon': {
        const side = 20
        const pts = [
          `${x - hw + side},${y - hh}`,
          `${x + hw - side},${y - hh}`,
          `${x + hw},${y}`,
          `${x + hw - side},${y + hh}`,
          `${x - hw + side},${y + hh}`,
          `${x - hw},${y}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'parallelogram': {
        const slant = 14
        const pts = [
          `${x - hw + slant},${y - hh}`,
          `${x + hw + slant},${y - hh}`,
          `${x + hw - slant},${y + hh}`,
          `${x - hw - slant},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'parallelogram-alt': {
        const slant = 14
        const pts = [
          `${x - hw - slant},${y - hh}`,
          `${x + hw - slant},${y - hh}`,
          `${x + hw + slant},${y + hh}`,
          `${x - hw + slant},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'trapezoid': {
        const slant = 18
        const pts = [
          `${x - hw + slant},${y - hh}`,
          `${x + hw - slant},${y - hh}`,
          `${x + hw},${y + hh}`,
          `${x - hw},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'trapezoid-alt': {
        const slant = 18
        const pts = [
          `${x - hw},${y - hh}`,
          `${x + hw},${y - hh}`,
          `${x + hw - slant},${y + hh}`,
          `${x - hw + slant},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'cylinder': {
        const rx = hw, ry = 8
        const top = y - hh, bot = y + hh
        const d = [
          `M ${x - rx},${top + ry}`,
          `A ${rx},${ry} 0 0 0 ${x + rx},${top + ry}`,
          `L ${x + rx},${bot - ry}`,
          `A ${rx},${ry} 0 0 1 ${x - rx},${bot - ry}`,
          'Z',
        ].join(' ')
        return (
          <>
            <path d={d} fill={fill} {...sharedStroke} />
            <ellipse cx={x} cy={top + ry} rx={rx} ry={ry} fill={fill}
              stroke={stroke} strokeWidth={strokeWidth} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'subroutine': {
        const inset = 8
        return (
          <>
            <rect x={x - hw} y={y - hh} width={width} height={height}
              fill={fill} {...sharedStroke} />
            <line x1={x - hw + inset} y1={y - hh} x2={x - hw + inset} y2={y + hh}
              stroke={stroke} strokeWidth={strokeWidth} />
            <line x1={x + hw - inset} y1={y - hh} x2={x + hw - inset} y2={y + hh}
              stroke={stroke} strokeWidth={strokeWidth} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'asymmetric': {
        const pts = [
          `${x - hw},${y - hh}`,
          `${x + hw},${y - hh}`,
          `${x + hw + 14},${y}`,
          `${x + hw},${y + hh}`,
          `${x - hw},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'lean-right': {
        const slant = 12
        const pts = [
          `${x - hw + slant},${y - hh}`,
          `${x + hw + slant},${y - hh}`,
          `${x + hw - slant},${y + hh}`,
          `${x - hw - slant},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }

      case 'lean-left': {
        const slant = 12
        const pts = [
          `${x - hw - slant},${y - hh}`,
          `${x + hw - slant},${y - hh}`,
          `${x + hw + slant},${y + hh}`,
          `${x - hw + slant},${y + hh}`,
        ].join(' ')
        return (
          <>
            <polygon points={pts} fill={fill} {...sharedStroke} />
            <NodeText x={x} y={y} label={node.label} fill={textFill} />
          </>
        )
      }
    }
  })()

  return (
    <g data-node-id={node.id} style={animStyle}>
      {shapeEl}
    </g>
  )
}, (prev, next) =>
  prev.node === next.node &&
  prev.layout === next.layout &&
  prev.selected === next.selected &&
  prev.dimmed === next.dimmed &&
  prev.theme === next.theme
)
