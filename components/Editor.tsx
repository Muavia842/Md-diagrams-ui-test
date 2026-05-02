'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { CodeEditor, MERMAID_SAMPLE } from './code/CodeEditor'
import { DiagramPanel } from './diagram/DiagramPanel'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { parseMermaidSource } from '@/lib/importer/parseMermaid'
import { documentToMermaid } from '@/lib/serializer/documentToMermaid'
import { GripVertical, Code2 } from 'lucide-react'

export function Editor() {
  const dispatch = useDiagramStore(s => s.dispatch)
  const isDark = useDiagramStore(s => s.ui.isDark)

  const [code, setCode] = useState(MERMAID_SAMPLE)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Resizable pane
  const [leftWidth, setLeftWidth] = useState(40)
  const dragRef = useRef<{ startX: number; startW: number } | null>(null)

  // How many upcoming store-subscriber firings to ignore
  // (incremented before we dispatch LOAD_DOCUMENT from code, decremented in subscriber)
  const ignoreNextStoreUpdatesRef = useRef(0)

  // Latest code ref to compare in subscriber without stale closure
  const codeRef = useRef(code)
  codeRef.current = code

  // On mount: parse sample and load — suppress the echo back to editor
  useEffect(() => {
    ignoreNextStoreUpdatesRef.current += 1
    const doc = parseMermaidSource(MERMAID_SAMPLE)
    dispatch({ type: 'LOAD_DOCUMENT', document: doc })
  }, [])

  // Subscribe to document store changes → keep code editor in sync
  // Only fires when canvas actions (not code-triggered LOAD_DOCUMENT) change the document
  useEffect(() => {
    const unsub = useDiagramStore.subscribe(
      s => s.document,
      (doc) => {
        // If this was a LOAD_DOCUMENT we dispatched from the editor, skip it
        if (ignoreNextStoreUpdatesRef.current > 0) {
          ignoreNextStoreUpdatesRef.current--
          return
        }
        // Canvas action changed the document — update the code editor
        const serialized = documentToMermaid(doc)
        if (serialized !== codeRef.current) {
          setCode(serialized)
        }
      }
    )
    return unsub
  }, [])

  const handleCodeChange = useCallback((newCode: string, _isProgrammatic: boolean) => {
    setCode(newCode)
    // _isProgrammatic is passed by CodeEditor when we programmatically set its value.
    // We don't use it here because our ignoreNextStoreUpdatesRef handles the loop prevention.
    if (_isProgrammatic) return

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      try {
        // Suppress the subscriber echo for this LOAD_DOCUMENT
        ignoreNextStoreUpdatesRef.current += 1
        const doc = parseMermaidSource(newCode)
        dispatch({ type: 'LOAD_DOCUMENT', document: doc })
      } catch {
        // Invalid Mermaid — undo the increment since dispatch won't fire
        ignoreNextStoreUpdatesRef.current = Math.max(0, ignoreNextStoreUpdatesRef.current - 1)
      }
    }, 300)
  }, [dispatch])

  // Go to code
  const handleGoToCode = useCallback((id: string) => {
    const lines = codeRef.current.split('\n')
    const lineIdx = lines.findIndex(l => l.includes(id))
    if (lineIdx >= 0) {
      console.log(`Go to code: ${id} on line ${lineIdx + 1}`)
    }
  }, [])

  // Divider drag
  const handleDividerDown = (e: React.MouseEvent) => {
    dragRef.current = { startX: e.clientX, startW: leftWidth }
    e.preventDefault()
  }

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!dragRef.current) return
      const container = window.document.getElementById('editor-container')
      if (!container) return
      const containerW = container.offsetWidth
      const dx = e.clientX - dragRef.current.startX
      const newW = Math.min(75, Math.max(20, dragRef.current.startW + (dx / containerW) * 100))
      setLeftWidth(newW)
    }
    const handleUp = () => { dragRef.current = null }
    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }
  }, [])

  return (
    <div
      id="editor-container"
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--bg-canvas)',
      }}
    >
      {/* Left pane: Code editor */}
      <div style={{ width: `${leftWidth}%`, display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '0 12px', height: 44,
          background: 'var(--bg-header)',
          borderBottom: '1px solid var(--border-color)',
          borderRight: '1px solid var(--border-color)',
          flexShrink: 0,
        }}>
          <Code2 size={16} color="var(--text-secondary)" />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Mermaid</span>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 4 }}>flowchart</span>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', borderRight: '1px solid var(--border-color)' }}>
          <CodeEditor value={code} onChange={handleCodeChange} isDark={isDark} />
        </div>
      </div>

      {/* Divider */}
      <div
        onMouseDown={handleDividerDown}
        style={{
          width: 6, flexShrink: 0, cursor: 'col-resize',
          background: 'var(--border-color)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 10,
        }}
      >
        <GripVertical size={14} color="var(--text-secondary)" />
      </div>

      {/* Right pane: Diagram */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <DiagramPanel onGoToCode={handleGoToCode} />
      </div>
    </div>
  )
}
