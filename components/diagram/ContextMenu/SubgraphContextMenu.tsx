'use client'

import React, { useState } from 'react'
import { ContextMenu, type MenuItem } from './ContextMenu'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { createNode, createSubgraph } from '@/lib/document/helpers'
import { PlusCircle, Code, Copy, Trash2, ChevronDown, ChevronUp } from 'lucide-react'

interface Props {
  subgraphId: string
  x: number
  y: number
  onClose: () => void
  onGoToCode: (id: string) => void
}

export function SubgraphContextMenu({ subgraphId, x, y, onClose, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const sg = useDiagramStore(s => s.document.subgraphs[subgraphId])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!sg) return null

  const items: MenuItem[] = [
    {
      label: sg.collapsed ? 'Expand' : 'Collapse',
      icon: sg.collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />,
      onClick: () => dispatch({ type: 'TOGGLE_SUBGRAPH_COLLAPSED', subgraphId }),
    },
    {
      label: 'Add Node Inside',
      icon: <PlusCircle size={14} />,
      onClick: () => {
        const node = createNode({ label: 'New Node' })
        dispatch({ type: 'ADD_NODE', node, subgraphId })
      },
    },
    {
      label: 'Add Nested Group',
      onClick: () => {
        const nested = createSubgraph({ label: 'Nested Group' })
        dispatch({ type: 'ADD_SUBGRAPH', subgraph: nested })
      },
    },
    { separator: true } as MenuItem,
    {
      label: 'Go to Code',
      icon: <Code size={14} />,
      onClick: () => onGoToCode(subgraphId),
    },
    {
      label: 'Duplicate',
      icon: <Copy size={14} />,
      onClick: () => dispatch({ type: 'DUPLICATE_SUBGRAPH', subgraphId }),
    },
    { separator: true } as MenuItem,
    {
      label: confirmDelete ? 'Confirm Delete' : 'Delete',
      icon: <Trash2 size={14} />,
      danger: true,
      onClick: () => {
        if (confirmDelete) {
          dispatch({ type: 'DELETE_SUBGRAPH', subgraphId })
          onClose()
        } else {
          setConfirmDelete(true)
        }
      },
    },
  ]

  return <ContextMenu items={items} x={x} y={y} onClose={onClose} />
}
