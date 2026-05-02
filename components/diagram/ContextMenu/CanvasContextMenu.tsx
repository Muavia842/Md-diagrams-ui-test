'use client'

import React from 'react'
import { ContextMenu, type MenuItem } from './ContextMenu'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { createNode, createSubgraph } from '@/lib/document/helpers'
import { PlusCircle, Layers, Maximize2, ClipboardCopy } from 'lucide-react'
import { documentToMermaid } from '@/lib/serializer/documentToMermaid'

interface Props {
  x: number
  y: number
  onClose: () => void
}

export function CanvasContextMenu({ x, y, onClose }: Props) {
  const dispatch = useDiagramStore(s => s.dispatch)
  const doc = useDiagramStore(s => s.document)

  const items: MenuItem[] = [
    {
      label: 'Add New Node',
      icon: <PlusCircle size={14} />,
      onClick: () => dispatch({ type: 'ADD_NODE', node: createNode({ label: 'New Node' }) }),
    },
    {
      label: 'Add Subgraph',
      icon: <Layers size={14} />,
      onClick: () => {
        const sg = createSubgraph({ label: 'Group' })
        const node = createNode({ label: 'Node' })
        sg.childIds.push(node.id)
        dispatch({ type: 'BATCH', actions: [
          { type: 'ADD_NODE', node },
          { type: 'ADD_SUBGRAPH', subgraph: sg },
        ]})
      },
    },
    { separator: true } as MenuItem,
    {
      label: 'Fit to Screen',
      icon: <Maximize2 size={14} />,
      onClick: () => dispatch({ type: 'FIT_TO_SCREEN' }),
    },
    {
      label: 'Copy as Mermaid',
      icon: <ClipboardCopy size={14} />,
      onClick: () => {
        const code = documentToMermaid(doc)
        navigator.clipboard.writeText(code).catch(() => {})
      },
    },
  ]

  return <ContextMenu items={items} x={x} y={y} onClose={onClose} />
}
