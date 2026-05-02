'use client'

import React, { useEffect, useRef, useCallback } from 'react'
import { EditorState, StateEffect } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightActiveLine } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { indentOnInput, bracketMatching, foldGutter, syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language'
import { searchKeymap } from '@codemirror/search'

// Annotation to mark programmatic updates (breaks the sync loop)
const PROGRAMMATIC_UPDATE = StateEffect.define<void>()

const MERMAID_SAMPLE = `flowchart TD
  A[Start] --> B{Is it working?}
  B -->|Yes| C[Great!]
  B -->|No| D[Debug]
  D --> E[Fix the bug]
  E --> B
  C --> F([End])`

interface Props {
  value: string
  onChange: (value: string, isProgrammatic: boolean) => void
  isDark?: boolean
}

export function CodeEditor({ value, onChange, isDark }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const isProgrammaticRef = useRef(false)

  useEffect(() => {
    if (!containerRef.current) return

    const updateListener = EditorView.updateListener.of(update => {
      if (update.docChanged) {
        const hasProgrammatic = update.transactions.some(tr =>
          tr.effects.some(e => e.is(PROGRAMMATIC_UPDATE))
        )
        onChange(update.state.doc.toString(), hasProgrammatic)
      }
    })

    const themeExtension = EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '13px',
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      },
      '.cm-content': {
        padding: '12px 0',
        caretColor: isDark ? '#e9ecef' : '#212529',
      },
      '.cm-scroller': {
        overflow: 'auto',
      },
      '.cm-gutters': {
        backgroundColor: isDark ? '#1c1d22' : '#f1f3f5',
        borderRight: `1px solid ${isDark ? '#373a40' : '#dee2e6'}`,
        color: isDark ? '#6c757d' : '#adb5bd',
      },
      '.cm-activeLineGutter': {
        backgroundColor: isDark ? '#2c2e33' : '#e9ecef',
      },
      '.cm-activeLine': {
        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
      },
      '&.cm-focused .cm-cursor': {
        borderLeftColor: isDark ? '#e9ecef' : '#212529',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
        backgroundColor: isDark ? '#264f78' : '#b3d4ff',
      },
    }, { dark: !!isDark })

    const state = EditorState.create({
      doc: value || MERMAID_SAMPLE,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        bracketMatching(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        themeExtension,
        updateListener,
        EditorView.lineWrapping,
      ],
    })

    const view = new EditorView({ state, parent: containerRef.current })
    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark]) // Recreate on theme change

  // Update editor content when value changes programmatically (from canvas edits)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const currentContent = view.state.doc.toString()
    if (currentContent === value) return

    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
      effects: PROGRAMMATIC_UPDATE.of(),
    })
  }, [value])

  return (
    <div
      ref={containerRef}
      className="h-full overflow-hidden"
      style={{
        background: isDark ? '#25262b' : '#ffffff',
        color: isDark ? '#e9ecef' : '#212529',
      }}
    />
  )
}

export { MERMAID_SAMPLE }
