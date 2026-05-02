import { produce, current } from 'immer'
import type { DocumentModel, DiagramNode } from '@/lib/document/types'
import type { Action } from '../actions'
import { EMPTY_DOCUMENT } from '@/lib/document/types'

export interface DocumentState {
  document: DocumentModel
  undoStack: DocumentModel[]
  redoStack: DocumentModel[]
}

export function getInitialDocumentState(): DocumentState {
  return {
    document: EMPTY_DOCUMENT,
    undoStack: [],
    redoStack: [],
  }
}

function pushUndo(state: DocumentState) {
  // Use current() to get a plain snapshot of the Immer draft (structuredClone fails on Proxy)
  state.undoStack.push(current(state.document) as DocumentModel)
  if (state.undoStack.length > 100) state.undoStack.shift()
  state.redoStack = []
}

export function reduceDocument(state: DocumentState, action: Action): DocumentState {
  switch (action.type) {
    case 'LOAD_DOCUMENT':
      return produce(state, draft => {
        draft.undoStack = []
        draft.redoStack = []
        draft.document = action.document
      })

    case 'ADD_NODE':
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.nodes[action.node.id] = action.node
        if (action.subgraphId && draft.document.subgraphs[action.subgraphId]) {
          draft.document.subgraphs[action.subgraphId].childIds.push(action.node.id)
        } else {
          draft.document.rootIds.push(action.node.id)
        }
      })

    case 'DELETE_NODE':
      return produce(state, draft => {
        pushUndo(draft)
        delete draft.document.nodes[action.nodeId]
        draft.document.rootIds = draft.document.rootIds.filter(id => id !== action.nodeId)
        for (const sg of Object.values(draft.document.subgraphs)) {
          sg.childIds = sg.childIds.filter(id => id !== action.nodeId)
        }
        for (const [eid, edge] of Object.entries(draft.document.edges)) {
          if (edge.source === action.nodeId || edge.target === action.nodeId) {
            delete draft.document.edges[eid]
          }
        }
      })

    case 'SET_NODE_LABEL':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.nodes[action.nodeId]) {
          draft.document.nodes[action.nodeId].label = action.label
        }
      })

    case 'SET_NODE_SHAPE':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.nodes[action.nodeId]) {
          draft.document.nodes[action.nodeId].shape = action.shape
        }
      })

    case 'SET_NODE_STYLE':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.nodes[action.nodeId]) {
          Object.assign(draft.document.nodes[action.nodeId].style, action.style)
        }
      })

    case 'SET_NODE_POSITION':
      return produce(state, draft => {
        if (draft.document.nodes[action.nodeId]) {
          draft.document.nodes[action.nodeId].fixedPosition = { x: action.x, y: action.y }
        }
      })

    case 'DUPLICATE_NODE': {
      const node = state.document.nodes[action.nodeId]
      if (!node) return state
      const newId = `${action.nodeId}_copy_${Date.now()}`
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.nodes[newId] = { ...structuredClone(node), id: newId, label: `${node.label} (copy)` }
        draft.document.rootIds.push(newId)
      })
    }

    case 'ADD_EDGE':
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.edges[action.edge.id] = action.edge
      })

    case 'DELETE_EDGE':
      return produce(state, draft => {
        pushUndo(draft)
        delete draft.document.edges[action.edgeId]
      })

    case 'SET_EDGE_LABEL':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.edges[action.edgeId]) {
          draft.document.edges[action.edgeId].label = action.label
        }
      })

    case 'SET_EDGE_STYLE':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.edges[action.edgeId]) {
          Object.assign(draft.document.edges[action.edgeId].style, action.style)
        }
      })

    case 'REVERSE_EDGE':
      return produce(state, draft => {
        pushUndo(draft)
        const edge = draft.document.edges[action.edgeId]
        if (edge) {
          const tmp = edge.source
          edge.source = edge.target
          edge.target = tmp
        }
      })

    case 'DUPLICATE_EDGE': {
      const edge = state.document.edges[action.edgeId]
      if (!edge) return state
      const newId = `${action.edgeId}_copy_${Date.now()}`
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.edges[newId] = { ...structuredClone(edge), id: newId }
      })
    }

    case 'ADD_SUBGRAPH':
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.subgraphs[action.subgraph.id] = action.subgraph
        action.subgraph.childIds.forEach(id => {
          draft.document.rootIds = draft.document.rootIds.filter(rid => rid !== id)
        })
      })

    case 'DELETE_SUBGRAPH':
      return produce(state, draft => {
        pushUndo(draft)
        const sg = draft.document.subgraphs[action.subgraphId]
        if (sg) {
          sg.childIds.forEach(id => draft.document.rootIds.push(id))
          delete draft.document.subgraphs[action.subgraphId]
        }
      })

    case 'SET_SUBGRAPH_LABEL':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.subgraphs[action.subgraphId]) {
          draft.document.subgraphs[action.subgraphId].label = action.label
        }
      })

    case 'SET_SUBGRAPH_STYLE':
      return produce(state, draft => {
        pushUndo(draft)
        if (draft.document.subgraphs[action.subgraphId]) {
          Object.assign(draft.document.subgraphs[action.subgraphId].style, action.style)
        }
      })

    case 'TOGGLE_SUBGRAPH_COLLAPSED':
      return produce(state, draft => {
        if (draft.document.subgraphs[action.subgraphId]) {
          draft.document.subgraphs[action.subgraphId].collapsed =
            !draft.document.subgraphs[action.subgraphId].collapsed
        }
      })

    case 'WRAP_IN_SUBGRAPH': {
      const sgId = `sg_${Date.now()}`
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.subgraphs[sgId] = {
          id: sgId, label: action.label, childIds: action.nodeIds, style: {}, collapsed: false,
        }
        draft.document.rootIds = draft.document.rootIds.filter(id => !action.nodeIds.includes(id))
      })
    }

    case 'DUPLICATE_SUBGRAPH': {
      const sg = state.document.subgraphs[action.subgraphId]
      if (!sg) return state
      const newSgId = `${action.subgraphId}_copy_${Date.now()}`
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.subgraphs[newSgId] = { ...structuredClone(sg), id: newSgId, label: `${sg.label} (copy)` }
      })
    }

    case 'SET_DIRECTION':
      return produce(state, draft => {
        pushUndo(draft)
        draft.document.metadata.direction = action.direction
      })

    case 'UNDO': {
      if (state.undoStack.length === 0) return state
      return produce(state, draft => {
        const prev = draft.undoStack.pop()!
        draft.redoStack.push(current(draft.document) as DocumentModel)
        draft.document = prev
      })
    }

    case 'REDO': {
      if (state.redoStack.length === 0) return state
      return produce(state, draft => {
        const next = draft.redoStack.pop()!
        draft.undoStack.push(current(draft.document) as DocumentModel)
        draft.document = next
      })
    }

    case 'BATCH':
      return action.actions.reduce(reduceDocument, state)

    default:
      return state
  }
}
