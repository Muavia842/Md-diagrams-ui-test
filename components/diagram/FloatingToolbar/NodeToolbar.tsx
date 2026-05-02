'use client'

import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { ColorPicker } from '../Pickers/ColorPicker'
import { ShapePicker } from '../Pickers/ShapePicker'
import { BorderPicker } from '../Pickers/BorderPicker'
import { Palette, Shapes, Type, Frame, Code, Copy, Trash2 } from 'lucide-react'
import type { NodeShape } from '@/lib/document/types'

interface Props {
  nodeId: string
  onGoToCode: (id: string) => void
}

function ToolBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        width: 30, height: 30, borderRadius: 6,
        border: '1px solid var(--border-color)',
        background: 'transparent',
        cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: danger ? '#dc2626' : 'var(--text-primary)',
      }}
    >
      {children}
    </button>
  )
}

export function NodeToolbar({ nodeId, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const node = useDiagramStore(s => s.document.nodes[nodeId])
  const [editingLabel, setEditingLabel] = useState(false)
  const [label, setLabel] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!node) return null

  const startLabelEdit = () => {
    setLabel(node.label)
    setEditingLabel(true)
  }
  const commitLabel = () => {
    dispatch({ type: 'SET_NODE_LABEL', nodeId, label })
    setEditingLabel(false)
  }

  if (editingLabel) {
    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <input
          autoFocus
          value={label}
          onChange={e => setLabel(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commitLabel(); if (e.key === 'Escape') setEditingLabel(false) }}
          onBlur={commitLabel}
          style={{
            padding: '3px 8px', borderRadius: 6,
            border: '1px solid var(--accent)',
            background: 'var(--bg-panel)',
            color: 'var(--text-primary)',
            fontSize: 13, outline: 'none', width: 140,
          }}
        />
      </div>
    )
  }

  return (
    <>
      {/* Color */}
      <Popover>
        <PopoverTrigger asChild>
          <button title="Fill Color" style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border-color)', background: node.style.background ?? 'var(--node-fill)', cursor: 'pointer' }} />
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <ColorPicker value={node.style.background} onChange={color => dispatch({ type: 'SET_NODE_STYLE', nodeId, style: { background: color } })} label="Fill Color" />
        </PopoverContent>
      </Popover>

      {/* Border Color */}
      <Popover>
        <PopoverTrigger asChild>
          <button title="Border Color" style={{ width: 30, height: 30, borderRadius: 6, border: `2px solid ${node.style.borderColor ?? 'var(--node-stroke)'}`, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Frame size={12} />
          </button>
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <ColorPicker value={node.style.borderColor} onChange={color => dispatch({ type: 'SET_NODE_STYLE', nodeId, style: { borderColor: color } })} label="Border Color" />
        </PopoverContent>
      </Popover>

      {/* Shape */}
      <Popover>
        <PopoverTrigger asChild>
          <ToolBtn title="Shape"><Shapes size={14} /></ToolBtn>
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <ShapePicker value={node.shape} onChange={shape => dispatch({ type: 'SET_NODE_SHAPE', nodeId, shape })} />
        </PopoverContent>
      </Popover>

      {/* Border style */}
      <Popover>
        <PopoverTrigger asChild>
          <ToolBtn title="Border Style">
            <span style={{ fontSize: 10, fontWeight: 700 }}>─</span>
          </ToolBtn>
        </PopoverTrigger>
        <PopoverContent style={{ zIndex: 9999, background: 'var(--menu-bg)', border: '1px solid var(--border-color)', borderRadius: 10, boxShadow: 'var(--menu-shadow)' }}>
          <BorderPicker
            width={node.style.borderWidth}
            dash={node.style.borderDash}
            onChange={(width, dash) => dispatch({ type: 'SET_NODE_STYLE', nodeId, style: { borderWidth: width, borderDash: dash } })}
          />
        </PopoverContent>
      </Popover>

      <div style={{ width: 1, height: 20, background: 'var(--border-color)' }} />

      {/* Label edit */}
      <ToolBtn title="Edit Label" onClick={startLabelEdit}><Type size={14} /></ToolBtn>
      {/* Go to code */}
      <ToolBtn title="Go to Code" onClick={() => onGoToCode(nodeId)}><Code size={14} /></ToolBtn>
      {/* Duplicate */}
      <ToolBtn title="Duplicate" onClick={() => dispatch({ type: 'DUPLICATE_NODE', nodeId })}><Copy size={14} /></ToolBtn>
      {/* Delete */}
      <ToolBtn
        title={confirmDelete ? 'Confirm Delete' : 'Delete'}
        danger
        onClick={() => {
          if (confirmDelete) {
            dispatch({ type: 'DELETE_NODE', nodeId })
            dispatch({ type: 'CLEAR_SELECTION' })
          } else {
            setConfirmDelete(true)
            setTimeout(() => setConfirmDelete(false), 3000)
          }
        }}
      >
        <Trash2 size={14} />
      </ToolBtn>
    </>
  )
}
