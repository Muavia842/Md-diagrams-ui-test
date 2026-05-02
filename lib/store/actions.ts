import type { DocumentModel, DiagramNode, DiagramEdge, DiagramSubgraph, NodeShape, NodeStyle, EdgeStyle, SubgraphStyle, DiagramDirection } from '@/lib/document/types'

export type Action =
  | { type: 'LOAD_DOCUMENT'; document: DocumentModel }
  | { type: 'ADD_NODE'; node: DiagramNode; subgraphId?: string }
  | { type: 'DELETE_NODE'; nodeId: string }
  | { type: 'SET_NODE_LABEL'; nodeId: string; label: string }
  | { type: 'SET_NODE_SHAPE'; nodeId: string; shape: NodeShape }
  | { type: 'SET_NODE_STYLE'; nodeId: string; style: Partial<NodeStyle> }
  | { type: 'SET_NODE_POSITION'; nodeId: string; x: number; y: number }
  | { type: 'DUPLICATE_NODE'; nodeId: string }
  | { type: 'ADD_EDGE'; edge: DiagramEdge }
  | { type: 'DELETE_EDGE'; edgeId: string }
  | { type: 'SET_EDGE_LABEL'; edgeId: string; label: string }
  | { type: 'SET_EDGE_STYLE'; edgeId: string; style: Partial<EdgeStyle> }
  | { type: 'REVERSE_EDGE'; edgeId: string }
  | { type: 'DUPLICATE_EDGE'; edgeId: string }
  | { type: 'ADD_SUBGRAPH'; subgraph: DiagramSubgraph }
  | { type: 'DELETE_SUBGRAPH'; subgraphId: string }
  | { type: 'SET_SUBGRAPH_LABEL'; subgraphId: string; label: string }
  | { type: 'SET_SUBGRAPH_STYLE'; subgraphId: string; style: Partial<SubgraphStyle> }
  | { type: 'TOGGLE_SUBGRAPH_COLLAPSED'; subgraphId: string }
  | { type: 'WRAP_IN_SUBGRAPH'; nodeIds: string[]; label: string }
  | { type: 'DUPLICATE_SUBGRAPH'; subgraphId: string }
  | { type: 'SET_DIRECTION'; direction: DiagramDirection }
  | { type: 'SELECT'; id: string | null; elementType?: 'node' | 'edge' | 'subgraph' }
  | { type: 'MULTI_SELECT_TOGGLE'; id: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'SET_ZOOM'; zoom: number }
  | { type: 'SET_PAN'; x: number; y: number }
  | { type: 'FIT_TO_SCREEN' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'BATCH'; actions: Action[] }
