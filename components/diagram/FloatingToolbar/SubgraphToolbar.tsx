'use client'

import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { ColorPicker } from '../Pickers/ColorPicker'
import { Code, Copy, Trash2, Type, ChevronDown, ChevronUp } from 'lucide-react'

interface Props {
  subgraphId: string
  onGoToCode: (id: string) => void
}

function ToolBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button title={title} onClick={onClick}
      style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: danger ? '#dc2626' : 'var(--text-primary)' }}
    >{children}</button>
  )
}

export function SubgraphToolbar({ subgraphId, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const sg = useDiagramStore(s => s.document.subgraphs[subgraphId])
  const [editingLabel, setEditingLabel] = useState(false)
  const [label, setLabel] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!sg) return null

  if (editingLabel) {
    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <input autoFocus value={label} onChange={e => setLabel(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { dispatch({ type: 'SET_SUBGRAPH_LABEL', subgraphId, label }); setEditingLabel(false) }
            if (e.key === 'Escape') setEditingLabel(false)
          }}
          onBlur={() => { dispatch({ type: 'SET_SUBGRAPH_LABEL', subgraphId, label }); setEditingLabel(false) }}
          style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid var(--accent)', background: 'var(--bg-panel)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', width: 140 }}
        />
      </div>
    )
  }

  return (
    <>
      {/* Fill color */}
      <Popover>
        <PopoverTrigger asChild>
          <button title="Fill Color" style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border-color)', background: sg.style.background ?? 'var(--subgraph-fill)', cursor: 'pointer' }} />
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <ColorPicker value={sg.style.background} onChange={color => dispatch({ type: 'SET_SUBGRAPH_STYLE', subgraphId, style: { background: color } })} label="Fill Color" />
        </PopoverContent>
      </Popover>

      <div style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
      <ToolBtn title="Edit Label" onClick={() => { setLabel(sg.label); setEditingLabel(true) }}><Type size={14} /></ToolBtn>
      <ToolBtn title={sg.collapsed ? 'Expand' : 'Collapse'} onClick={() => dispatch({ type: 'TOGGLE_SUBGRAPH_COLLAPSED', subgraphId })}>
        {sg.collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </ToolBtn>
      <ToolBtn title="Go to Code" onClick={() => onGoToCode(subgraphId)}><Code size={14} /></ToolBtn>
      <ToolBtn title="Duplicate" onClick={() => dispatch({ type: 'DUPLICATE_SUBGRAPH', subgraphId })}><Copy size={14} /></ToolBtn>
      <ToolBtn title={confirmDelete ? 'Confirm Delete' : 'Delete'} danger onClick={() => {
        if (confirmDelete) { dispatch({ type: 'DELETE_SUBGRAPH', subgraphId }); dispatch({ type: 'CLEAR_SELECTION' }) }
        else { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 3000) }
      }}><Trash2 size={14} /></ToolBtn>
    </>
  )
}
