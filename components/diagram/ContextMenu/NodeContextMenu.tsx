'use client'

import React, { useState } from 'react'
import { ContextMenu, type MenuItem } from './ContextMenu'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { createNode, createEdge, createSubgraph } from '@/lib/document/helpers'
import { Copy, Trash2, Link, Code, Layers, PlusCircle, ChevronUp } from 'lucide-react'

interface Props {
  nodeId: string
  x: number
  y: number
  onClose: () => void
  onGoToCode: (nodeId: string) => void
}

export function NodeContextMenu({ nodeId, x, y, onClose, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const node = useDiagramStore(s => s.document.nodes[nodeId])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!node) return null

  const items: MenuItem[] = [
    {
      label: 'Add Child Node',
      icon: <PlusCircle size={14} />,
      onClick: () => {
        const child = createNode({ label: 'New Node' })
        const edge = createEdge(nodeId, child.id)
        dispatch({ type: 'BATCH', actions: [
          { type: 'ADD_NODE', node: child },
          { type: 'ADD_EDGE', edge },
        ]})
      },
    },
    {
      label: 'Add Parent Node',
      icon: <ChevronUp size={14} />,
      onClick: () => {
        const parent = createNode({ label: 'New Node' })
        const edge = createEdge(parent.id, nodeId)
        dispatch({ type: 'BATCH', actions: [
          { type: 'ADD_NODE', node: parent },
          { type: 'ADD_EDGE', edge },
        ]})
      },
    },
    {
      label: 'Connect to…',
      icon: <Link size={14} />,
      onClick: () => {
        // Triggers connect mode in parent — handled by onClose signal
        dispatch({ type: 'SELECT', id: nodeId, elementType: 'node' })
      },
    },
    {
      label: 'Wrap in Subgraph',
      icon: <Layers size={14} />,
      onClick: () => {
        dispatch({ type: 'WRAP_IN_SUBGRAPH', nodeIds: [nodeId], label: 'Group' })
      },
    },
    { separator: true } as MenuItem,
    {
      label: 'Go to Code',
      icon: <Code size={14} />,
      onClick: () => onGoToCode(nodeId),
    },
    {
      label: 'Duplicate',
      icon: <Copy size={14} />,
      onClick: () => dispatch({ type: 'DUPLICATE_NODE', nodeId }),
    },
    { separator: true } as MenuItem,
    {
      label: confirmDelete ? 'Confirm Delete' : 'Delete',
      icon: <Trash2 size={14} />,
      danger: true,
      onClick: () => {
        if (confirmDelete) {
          dispatch({ type: 'DELETE_NODE', nodeId })
          dispatch({ type: 'CLEAR_SELECTION' })
          onClose()
        } else {
          setConfirmDelete(true)
        }
      },
    },
  ]

  return <ContextMenu items={items} x={x} y={y} onClose={onClose} />
}
