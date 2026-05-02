'use client'

import React from 'react'
import { ZoomIn, ZoomOut, Maximize2, RotateCcw, RotateCw } from 'lucide-react'
import { useDiagramStore, useCanUndo, useCanRedo } from '@/lib/store/useDiagramStore'

export function DiagramControls() {
  const dispatch = useDiagramStore(s => s.dispatch)
  const zoom = useDiagramStore(s => s.viewport.zoom)
  const canUndo = useCanUndo()
  const canRedo = useCanRedo()

  const btnStyle = (disabled = false): React.CSSProperties => ({
    width: 32,
    height: 32,
    borderRadius: 8,
    border: '1px solid var(--border-color)',
    background: 'var(--toolbar-bg)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: disabled ? 'var(--text-secondary)' : 'var(--text-primary)',
    opacity: disabled ? 0.5 : 1,
    boxShadow: 'var(--toolbar-shadow)',
    flexShrink: 0,
  })

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 16,
        right: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        zIndex: 20,
      }}
    >
      <button style={btnStyle(!canUndo)} disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })} title="Undo (Ctrl+Z)">
        <RotateCcw size={14} />
      </button>
      <button style={btnStyle(!canRedo)} disabled={!canRedo} onClick={() => dispatch({ type: 'REDO' })} title="Redo (Ctrl+Shift+Z)">
        <RotateCw size={14} />
      </button>
      <div style={{ height: 1, background: 'var(--border-color)', margin: '2px 0' }} />
      <button style={btnStyle()} onClick={() => dispatch({ type: 'SET_ZOOM', zoom: zoom * 1.25 })} title="Zoom In">
        <ZoomIn size={14} />
      </button>
      <button style={btnStyle()} onClick={() => dispatch({ type: 'SET_ZOOM', zoom: zoom / 1.25 })} title="Zoom Out">
        <ZoomOut size={14} />
      </button>
      <button style={btnStyle()} onClick={() => dispatch({ type: 'FIT_TO_SCREEN' })} title="Fit to Screen">
        <Maximize2 size={14} />
      </button>
      <div style={{ height: 1, background: 'var(--border-color)', margin: '2px 0' }} />
      <div
        style={{
          fontSize: 10,
          textAlign: 'center',
          color: 'var(--text-secondary)',
          padding: '2px 4px',
          background: 'var(--toolbar-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: 6,
          boxShadow: 'var(--toolbar-shadow)',
        }}
      >
        {Math.round(zoom * 100)}%
      </div>
    </div>
  )
}
