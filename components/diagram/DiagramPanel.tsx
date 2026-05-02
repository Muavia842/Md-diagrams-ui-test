'use client'

import React, { useRef, useState, useEffect } from 'react'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { DiagramCanvas, type DiagramCanvasHandle } from './DiagramCanvas'
import { DirectionPicker } from './Pickers/DirectionPicker'
import { PatternSelector } from './Pickers/PatternSelector'
import { darkTheme, lightTheme } from '@/lib/theme/themes'
import type { DiagramDirection } from '@/lib/document/types'
import { Moon, Sun, Download, ChevronDown, ChevronUp, Maximize, Minimize } from 'lucide-react'

interface Props {
  onGoToCode: (id: string) => void
}

export function DiagramPanel({ onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const ui = useDiagramStore(s => s.ui)
  const document = useDiagramStore(s => s.document)
  const canvasRef = useRef<DiagramCanvasHandle>(null)
  const [presentationMode, setPresentationMode] = useState(false)

  const direction = ui.directionOverride ?? document.metadata.direction

  // Detect system dark mode on first mount
  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (prefersDark && !ui.isDark) {
      window.document.documentElement.classList.add('dark')
      useDiagramStore.setState(s => ({ ui: { ...s.ui, isDark: true, theme: darkTheme } }))
    }
  }, [])

  const toggleTheme = () => {
    const next = ui.isDark ? lightTheme : darkTheme
    // Update CSS custom props on html element
    if (!ui.isDark) {
      window.document.documentElement.classList.add('dark')
    } else {
      window.document.documentElement.classList.remove('dark')
    }
    // Update store manually (hacky but avoids extra action for testing)
    useDiagramStore.setState(s => ({ ui: { ...s.ui, isDark: !s.ui.isDark, theme: next } }))
  }

  const setPattern = (pattern: typeof ui.pattern, opacity: number) => {
    useDiagramStore.setState(s => ({ ui: { ...s.ui, pattern, patternOpacity: opacity } }))
  }

  const setDirection = (dir: DiagramDirection) => {
    useDiagramStore.setState(s => ({ ui: { ...s.ui, directionOverride: dir } }))
    dispatch({ type: 'SET_DIRECTION', direction: dir })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-panel)', borderLeft: '1px solid var(--border-color)' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 12px', height: 44, borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-header)', gap: 8, flexShrink: 0,
      }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Preview</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            onClick={toggleTheme}
            title={ui.isDark ? 'Light mode' : 'Dark mode'}
            style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}
          >
            {ui.isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            onClick={() => setPresentationMode(p => !p)}
            title="Presentation mode (F11)"
            style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}
          >
            {presentationMode ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <DiagramCanvas ref={canvasRef} onGoToCode={onGoToCode} />

        {/* Presentation mode overlay */}
        {presentationMode && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 2000,
              background: ui.theme.background,
              display: 'flex', flexDirection: 'column',
            }}
            onKeyDown={e => { if (e.key === 'Escape' || e.key === 'F11') setPresentationMode(false) }}
            tabIndex={0}
          >
            <button
              onClick={() => setPresentationMode(false)}
              style={{
                position: 'absolute', top: 16, right: 16, zIndex: 2001,
                padding: '6px 12px', borderRadius: 8,
                border: '1px solid var(--border-color)', background: 'var(--toolbar-bg)',
                cursor: 'pointer', color: 'var(--text-primary)', fontSize: 12,
              }}
            >
              Exit (Esc)
            </button>
            <DiagramCanvas ref={canvasRef} onGoToCode={onGoToCode} />
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8,
        padding: '6px 12px', borderTop: '1px solid var(--border-color)',
        background: 'var(--bg-header)', flexShrink: 0, minHeight: 44,
      }}>
        <DirectionPicker value={direction} onChange={setDirection} />
        <div style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
        <PatternSelector pattern={ui.pattern} opacity={ui.patternOpacity} onChange={setPattern} />
        <div style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
        <button
          onClick={() => canvasRef.current?.expandAll()}
          title="Expand all subgraphs"
          style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}
        >
          <ChevronDown size={12} /> Expand All
        </button>
        <button
          onClick={() => canvasRef.current?.collapseAll()}
          title="Collapse all subgraphs"
          style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}
        >
          <ChevronUp size={12} /> Collapse All
        </button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          <button
            onClick={() => canvasRef.current?.exportDiagram('svg')}
            title="Export SVG"
            style={{ padding: '3px 10px', borderRadius: 6, fontSize: 11, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <Download size={12} /> SVG
          </button>
          <button
            onClick={() => canvasRef.current?.exportDiagram('png')}
            title="Export PNG (2×)"
            style={{ padding: '3px 10px', borderRadius: 6, fontSize: 11, border: '1px solid var(--border-color)', background: 'var(--accent)', cursor: 'pointer', color: '#fff', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <Download size={12} /> PNG
          </button>
        </div>
      </div>
    </div>
  )
}
