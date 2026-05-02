import type { DiagramNode, DiagramEdge, DiagramSubgraph, NodeShape, EdgeArrowType, EdgeLook } from './types'

let counter = 0
function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${++counter}`
}

export function createNode(partial: Partial<DiagramNode> & { id?: string }): DiagramNode {
  return {
    id: partial.id ?? uid('node'),
    label: partial.label ?? 'New Node',
    shape: partial.shape ?? 'rectangle',
    style: partial.style ?? {},
    fixedPosition: partial.fixedPosition,
  }
}

export function createEdge(source: string, target: string, partial?: Partial<DiagramEdge>): DiagramEdge {
  return {
    id: partial?.id ?? uid('edge'),
    source,
    target,
    label: partial?.label,
    style: {
      arrowType: 'point',
      look: 'classic',
      ...partial?.style,
    },
  }
}

export function createSubgraph(partial?: Partial<DiagramSubgraph>): DiagramSubgraph {
  return {
    id: partial?.id ?? uid('sg'),
    label: partial?.label ?? 'Group',
    childIds: partial?.childIds ?? [],
    style: partial?.style ?? {},
    collapsed: false,
  }
}
