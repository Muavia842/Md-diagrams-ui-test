'use client'

import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { DocumentModel, DiagramDirection } from '@/lib/document/types'
import type { Action } from './actions'
import { reduceDocument, getInitialDocumentState, type DocumentState } from './slices/documentSlice'
import type { Theme } from '@/lib/theme/themes'
import { lightTheme } from '@/lib/theme/themes'

export interface SelectionState {
  selectedIds: Set<string>
  focusedId: string | null
  selectedType: 'node' | 'edge' | 'subgraph' | null
}

export interface ViewportState {
  zoom: number
  panX: number
  panY: number
  fitRequested: number
}

export interface UIState {
  theme: Theme
  isDark: boolean
  pattern: 'none' | 'dots' | 'grid' | 'cross' | 'graph'
  patternDensity: 'fine' | 'medium' | 'coarse'
  patternOpacity: number
  directionOverride: DiagramDirection | null
  presentationMode: boolean
}

interface DiagramStore extends DocumentState {
  selection: SelectionState
  viewport: ViewportState
  ui: UIState
  dispatch: (action: Action) => void
}

export const useDiagramStore = create<DiagramStore>()(
  subscribeWithSelector((set, get) => ({
    ...getInitialDocumentState(),

    selection: {
      selectedIds: new Set(),
      focusedId: null,
      selectedType: null,
    },

    viewport: {
      zoom: 1,
      panX: 0,
      panY: 0,
      fitRequested: 0,
    },

    ui: {
      theme: lightTheme,
      isDark: false,
      pattern: 'dots',
      patternDensity: 'medium',
      patternOpacity: 40,
      directionOverride: null,
      presentationMode: false,
    },

    dispatch: (action: Action) => {
      const state = get()

      if (action.type === 'SELECT') {
        set(s => ({
          selection: {
            selectedIds: action.id ? new Set([action.id]) : new Set(),
            focusedId: action.id ?? null,
            selectedType: action.elementType ?? null,
          },
        }))
        return
      }

      if (action.type === 'MULTI_SELECT_TOGGLE') {
        set(s => {
          const next = new Set(s.selection.selectedIds)
          if (next.has(action.id)) next.delete(action.id)
          else next.add(action.id)
          return { selection: { ...s.selection, selectedIds: next, focusedId: action.id } }
        })
        return
      }

      if (action.type === 'CLEAR_SELECTION') {
        set({ selection: { selectedIds: new Set(), focusedId: null, selectedType: null } })
        return
      }

      if (action.type === 'SET_ZOOM') {
        set(s => ({ viewport: { ...s.viewport, zoom: Math.min(4, Math.max(0.1, action.zoom)) } }))
        return
      }

      if (action.type === 'SET_PAN') {
        set(s => ({ viewport: { ...s.viewport, panX: action.x, panY: action.y } }))
        return
      }

      if (action.type === 'FIT_TO_SCREEN') {
        set(s => ({ viewport: { ...s.viewport, fitRequested: s.viewport.fitRequested + 1 } }))
        return
      }

      // All document mutations go through reduceDocument
      const docState = { document: state.document, undoStack: state.undoStack, redoStack: state.redoStack }
      const next = reduceDocument(docState, action)
      set({ document: next.document, undoStack: next.undoStack, redoStack: next.redoStack })
    },
  }))
)

export function useDocument() {
  return useDiagramStore(s => s.document)
}

export function useSelection() {
  return useDiagramStore(s => s.selection)
}

export function useViewport() {
  return useDiagramStore(s => s.viewport)
}

export function useUI() {
  return useDiagramStore(s => s.ui)
}

export function useDispatch() {
  return useDiagramStore(s => s.dispatch)
}

export function useCanUndo() {
  return useDiagramStore(s => s.undoStack.length > 0)
}

export function useCanRedo() {
  return useDiagramStore(s => s.redoStack.length > 0)
}
