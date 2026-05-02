'use client'

import React, { useState } from 'react'
import { ContextMenu, type MenuItem } from './ContextMenu'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { ArrowLeftRight, Code, Copy, Trash2 } from 'lucide-react'
import type { EdgeLook, EdgeArrowType } from '@/lib/document/types'

interface Props {
  edgeId: string
  x: number
  y: number
  onClose: () => void
  onGoToCode: (edgeId: string) => void
}

const LOOKS: EdgeLook[] = ['classic', 'smooth', 'curved', 'dashed', 'dotted', 'double', 'thick', 'bezier', 'straight']
const ARROW_TYPES: EdgeArrowType[] = ['point', 'none', 'cross', 'double-cross', 'circle', 'double-circle', 'double-point']

export function EdgeContextMenu({ edgeId, x, y, onClose, onGoToCode }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const edge = useDiagramStore(s => s.document.edges[edgeId])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!edge) return null

  const items: MenuItem[] = [
    {
      label: 'Look',
      submenu: LOOKS.map(look => ({
        label: look.charAt(0).toUpperCase() + look.slice(1),
        onClick: () => dispatch({ type: 'SET_EDGE_STYLE', edgeId, style: { look } }),
      })),
    },
    {
      label: 'Arrow Type',
      submenu: ARROW_TYPES.map(arrowType => ({
        label: arrowType.charAt(0).toUpperCase() + arrowType.slice(1).replace('-', ' '),
        onClick: () => dispatch({ type: 'SET_EDGE_STYLE', edgeId, style: { arrowType } }),
      })),
    },
    {
      label: edge.style.dash?.length ? 'Make Solid' : 'Make Dashed',
      onClick: () => dispatch({
        type: 'SET_EDGE_STYLE', edgeId,
        style: { dash: edge.style.dash?.length ? [] : [6, 4] }
      }),
    },
    { separator: true } as MenuItem,
    {
      label: 'Reverse Direction',
      icon: <ArrowLeftRight size={14} />,
      onClick: () => dispatch({ type: 'REVERSE_EDGE', edgeId }),
    },
    {
      label: 'Go to Code',
      icon: <Code size={14} />,
      onClick: () => onGoToCode(edgeId),
    },
    {
      label: 'Duplicate',
      icon: <Copy size={14} />,
      onClick: () => dispatch({ type: 'DUPLICATE_EDGE', edgeId }),
    },
    { separator: true } as MenuItem,
    {
      label: confirmDelete ? 'Confirm Delete' : 'Delete',
      icon: <Trash2 size={14} />,
      danger: true,
      onClick: () => {
        if (confirmDelete) {
          dispatch({ type: 'DELETE_EDGE', edgeId })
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
