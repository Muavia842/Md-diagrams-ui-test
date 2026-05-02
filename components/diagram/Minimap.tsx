'use client'

import React, { memo } from 'react'
import type { DocumentModel, LayoutResult } from '@/lib/document/types'
import type { Theme } from '@/lib/theme/themes'

interface Props {
  document: DocumentModel
  layout: LayoutResult
  theme: Theme
  viewport: { zoom: number; panX: number; panY: number }
  containerSize: { width: number; height: number }
  onJump: (x: number, y: number) => void
}

const MINIMAP_W = 140
const MINIMAP_H = 100

export const Minimap = memo(function Minimap({ document: doc, layout, theme, viewport, containerSize, onJump }: Props) {
  const { bounds } = layout
  if (bounds.width === 0 || Object.keys(doc.nodes).length === 0) return null

  const scaleX = MINIMAP_W / bounds.width
  const scaleY = MINIMAP_H / bounds.height
  const scale = Math.min(scaleX, scaleY)

  function handleClick(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = (e.clientX - rect.left) / scale
    const my = (e.clientY - rect.top) / scale
    onJump(mx, my)
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 16,
        left: 16,
        background: 'var(--toolbar-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: 8,
        overflow: 'hidden',
        boxShadow: 'var(--toolbar-shadow)',
        zIndex: 20,
        opacity: 0.9,
      }}
    >
      <svg
        width={MINIMAP_W}
        height={MINIMAP_H}
        style={{ cursor: 'crosshair', display: 'block' }}
        onClick={handleClick}
      >
        {/* Nodes */}
        {Object.values(doc.nodes).map(node => {
          const n = layout.nodes[node.id]
          if (!n) return null
          return (
            <rect
              key={node.id}
              x={(n.x - n.width / 2) * scale}
              y={(n.y - n.height / 2) * scale}
              width={n.width * scale}
              height={n.height * scale}
              fill={node.style.background ?? theme.nodeFill}
              stroke={node.style.borderColor ?? theme.nodeStroke}
              strokeWidth={0.5}
              rx={1}
            />
          )
        })}

        {/* Viewport rect */}
        <rect
          x={(-viewport.panX / viewport.zoom) * scale}
          y={(-viewport.panY / viewport.zoom) * scale}
          width={(containerSize.width / viewport.zoom) * scale}
          height={(containerSize.height / viewport.zoom) * scale}
          fill="none"
          stroke={theme.selectionColor}
          strokeWidth={1}
          strokeDasharray="2,2"
          opacity={0.7}
        />
      </svg>
    </div>
  )
})
