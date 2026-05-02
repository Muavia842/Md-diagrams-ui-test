export type NodeShape =
  | 'rectangle'
  | 'rounded-rectangle'
  | 'stadium'
  | 'circle'
  | 'double-circle'
  | 'diamond'
  | 'hexagon'
  | 'parallelogram'
  | 'parallelogram-alt'
  | 'trapezoid'
  | 'trapezoid-alt'
  | 'cylinder'
  | 'subroutine'
  | 'asymmetric'
  | 'lean-right'
  | 'lean-left'

export interface NodeStyle {
  background?: string
  borderColor?: string
  textColor?: string
  borderWidth?: number
  borderDash?: number[]
}

export interface DiagramNode {
  id: string
  label: string
  shape: NodeShape
  style: NodeStyle
  fixedPosition?: { x: number; y: number }
}

export type EdgeArrowType =
  | 'none'
  | 'cross'
  | 'double-cross'
  | 'point'
  | 'double-point'
  | 'circle'
  | 'double-circle'

export type EdgeLook =
  | 'classic'
  | 'smooth'
  | 'curved'
  | 'dashed'
  | 'dotted'
  | 'double'
  | 'thick'
  | 'bezier'
  | 'straight'

export interface EdgeStyle {
  color?: string
  thickness?: number
  dash?: number[]
  arrowType: EdgeArrowType
  look: EdgeLook
  animation?: 'none' | 'slow' | 'fast'
}

export interface DiagramEdge {
  id: string
  source: string
  target: string
  label?: string
  style: EdgeStyle
}

export interface SubgraphStyle {
  background?: string
  borderColor?: string
  borderDash?: number[]
}

export interface DiagramSubgraph {
  id: string
  label: string
  childIds: string[]
  style: SubgraphStyle
  collapsed?: boolean
}

export type DiagramDirection = 'TD' | 'LR' | 'BT' | 'RL'

export interface DocumentMetadata {
  diagramType: 'flowchart'
  direction: DiagramDirection
  title?: string
}

export interface DocumentModel {
  nodes: Record<string, DiagramNode>
  edges: Record<string, DiagramEdge>
  subgraphs: Record<string, DiagramSubgraph>
  rootIds: string[]
  metadata: DocumentMetadata
  rawSource: string
}

export interface LayoutNode {
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutEdge {
  waypoints: { x: number; y: number }[]
}

export interface LayoutSubgraph {
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutResult {
  nodes: Record<string, LayoutNode>
  edges: Record<string, LayoutEdge>
  subgraphs: Record<string, LayoutSubgraph>
  bounds: { width: number; height: number }
  /** IDs of subgraphs that are currently collapsed (rendered as a box, children hidden) */
  collapsedSubgraphIds: Set<string>
}

export const EMPTY_DOCUMENT: DocumentModel = {
  nodes: {},
  edges: {},
  subgraphs: {},
  rootIds: [],
  metadata: { diagramType: 'flowchart', direction: 'TD' },
  rawSource: '',
}
