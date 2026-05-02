'use client'

import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { ColorPicker } from '../Pickers/ColorPicker'
import { ArrowLeftRight, Code, Copy, Trash2, Type } from 'lucide-react'
import type { EdgeLook } from '@/lib/document/types'

interface Props {
  edgeId: string
  onGoToCode: (id: string) => void
}

const LOOKS: EdgeLook[] = ['classic', 'smooth', 'dashed', 'dotted', 'thick', 'straight']

function ToolBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button title={title} onClick={onClick}
      style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: danger ? '#dc2626' : 'var(--text-primary)' }}
    >{children}</button>
  )
}

export function EdgeToolbar({ edgeId, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const edge = useDiagramStore(s => s.document.edges[edgeId])
  const [editingLabel, setEditingLabel] = useState(false)
  const [label, setLabel] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!edge) return null

  if (editingLabel) {
    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <input autoFocus value={label} onChange={e => setLabel(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { dispatch({ type: 'SET_EDGE_LABEL', edgeId, label }); setEditingLabel(false) }
            if (e.key === 'Escape') setEditingLabel(false)
          }}
          onBlur={() => { dispatch({ type: 'SET_EDGE_LABEL', edgeId, label }); setEditingLabel(false) }}
          style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid var(--accent)', background: 'var(--bg-panel)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', width: 120 }}
        />
      </div>
    )
  }

  return (
    <>
      {/* Edge color */}
      <Popover>
        <PopoverTrigger asChild>
          <button title="Edge Color" style={{ width: 30, height: 30, borderRadius: 6, border: `2px solid ${edge.style.color ?? 'var(--edge-stroke)'}`, background: 'transparent', cursor: 'pointer' }} />
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <ColorPicker value={edge.style.color} onChange={color => dispatch({ type: 'SET_EDGE_STYLE', edgeId, style: { color } })} label="Edge Color" />
        </PopoverContent>
      </Popover>

      {/* Look picker */}
      <Popover>
        <PopoverTrigger asChild>
          <button title="Edge Look" style={{ padding: '0 8px', height: 30, borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', fontSize: 11, color: 'var(--text-primary)' }}>
            {edge.style.look ?? 'classic'}
          </button>
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)', padding: 8 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 120 }}>
            {LOOKS.map(look => (
              <button key={look} onClick={() => dispatch({ type: 'SET_EDGE_STYLE', edgeId, style: { look } })}
                style={{ padding: '5px 10px', textAlign: 'left', borderRadius: 6, border: 'none', background: edge.style.look === look ? 'var(--accent)' : 'transparent', color: edge.style.look === look ? '#fff' : 'var(--text-primary)', cursor: 'pointer', fontSize: 12 }}>
                {look}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <div style={{ width: 1, height: 20, background: 'var(--border-color)' }} />
      <ToolBtn title="Edit Label" onClick={() => { setLabel(edge.label ?? ''); setEditingLabel(true) }}><Type size={14} /></ToolBtn>
      <ToolBtn title="Reverse" onClick={() => dispatch({ type: 'REVERSE_EDGE', edgeId })}><ArrowLeftRight size={14} /></ToolBtn>
      <ToolBtn title="Go to Code" onClick={() => onGoToCode(edgeId)}><Code size={14} /></ToolBtn>
      <ToolBtn title="Duplicate" onClick={() => dispatch({ type: 'DUPLICATE_EDGE', edgeId })}><Copy size={14} /></ToolBtn>
      <ToolBtn title={confirmDelete ? 'Confirm Delete' : 'Delete'} danger onClick={() => {
        if (confirmDelete) { dispatch({ type: 'DELETE_EDGE', edgeId }); dispatch({ type: 'CLEAR_SELECTION' }) }
        else { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 3000) }
      }}><Trash2 size={14} /></ToolBtn>
    </>
  )
}
