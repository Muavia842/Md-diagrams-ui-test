'use client'

import React, { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useFloating, offset, flip, shift, autoUpdate } from '@floating-ui/react'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import type { LayoutResult } from '@/lib/document/types'
import { NodeToolbar } from './NodeToolbar'
import { EdgeToolbar } from './EdgeToolbar'
import { SubgraphToolbar } from './SubgraphToolbar'

interface Props {
  layout: LayoutResult
  canvasRef: React.RefObject<HTMLDivElement | null>
  zoom: number
  panX: number
  panY: number
  onGoToCode: (id: string) => void
}

export function ElementToolbar({ layout, canvasRef, zoom, panX, panY, onGoToCode }: Props) {
  const selection = useDiagramStore(s => s.selection)
  const { focusedId, selectedType } = selection
  if (!focusedId || !selectedType) return null

  const nodeLayout = layout.nodes[focusedId]
  const edgeLayout = layout.edges[focusedId]
  const sgLayout = layout.subgraphs[focusedId]

  let anchorX = 0, anchorY = 0

  if (nodeLayout) {
    anchorX = nodeLayout.x * zoom + panX
    anchorY = (nodeLayout.y - nodeLayout.height / 2) * zoom + panY - 8
  } else if (sgLayout) {
    anchorX = sgLayout.x * zoom + panX
    anchorY = (sgLayout.y - sgLayout.height / 2) * zoom + panY - 8
  } else if (edgeLayout && edgeLayout.waypoints.length > 0) {
    const mid = edgeLayout.waypoints[Math.floor(edgeLayout.waypoints.length / 2)]
    anchorX = mid.x * zoom + panX
    anchorY = mid.y * zoom + panY - 24
  }

  if (!canvasRef.current) return null
  const canvasRect = canvasRef.current.getBoundingClientRect()

  const toolbarStyle: React.CSSProperties = {
    position: 'fixed',
    left: canvasRect.left + anchorX,
    top: canvasRect.top + anchorY,
    transform: 'translateX(-50%) translateY(-100%)',
    zIndex: 1000,
    display: 'flex',
    gap: 4,
    padding: '6px 8px',
    background: 'var(--toolbar-bg)',
    border: '1px solid var(--border-color)',
    borderRadius: 10,
    boxShadow: 'var(--toolbar-shadow)',
    alignItems: 'center',
  }

  return createPortal(
    <div style={toolbarStyle}>
      {selectedType === 'node' && (
        <NodeToolbar nodeId={focusedId} onGoToCode={onGoToCode} />
      )}
      {selectedType === 'edge' && (
        <EdgeToolbar edgeId={focusedId} onGoToCode={onGoToCode} />
      )}
      {selectedType === 'subgraph' && (
        <SubgraphToolbar subgraphId={focusedId} onGoToCode={onGoToCode} />
      )}
    </div>,
    document.body
  )
}
