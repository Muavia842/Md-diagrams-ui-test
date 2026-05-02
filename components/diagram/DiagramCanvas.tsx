'use client'

import React, { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react'
import { useDiagramStore } from '@/lib/store/useDiagramStore'
import { runDagre } from '@/lib/layout/runDagre'
import { renderDocument } from '@/lib/renderer/renderDocument'
import type { LayoutResult } from '@/lib/document/types'
import { hitTest } from '@/lib/interaction/hitTest'
import { BackgroundLayer } from './BackgroundLayer'
import { DiagramControls } from './DiagramControls'
import { Minimap } from './Minimap'
import { ElementToolbar } from './FloatingToolbar/ElementToolbar'
import { CanvasContextMenu } from './ContextMenu/CanvasContextMenu'
import { NodeContextMenu } from './ContextMenu/NodeContextMenu'
import { EdgeContextMenu } from './ContextMenu/EdgeContextMenu'
import { SubgraphContextMenu } from './ContextMenu/SubgraphContextMenu'
import { exportSvg, exportPng } from '@/lib/export/exportSvg'
import { createEdge } from '@/lib/document/helpers'
import { clipPointToNodeBorder } from '@/lib/layout/runDagre'

interface ContextMenuState {
  type: 'canvas' | 'node' | 'edge' | 'subgraph'
  id?: string
  x: number
  y: number
}

export interface DiagramCanvasHandle {
  fitToScreen: () => void
  exportDiagram: (format: 'svg' | 'png') => void
  expandAll: () => void
  collapseAll: () => void
}

interface Props {
  onGoToCode: (id: string) => void
}

export const DiagramCanvas = forwardRef<DiagramCanvasHandle, Props>(function DiagramCanvas({ onGoToCode }, ref) {
  const document = useDiagramStore(s => s.document)
  const dispatch = useDiagramStore(s => s.dispatch)
  const selection = useDiagramStore(s => s.selection)
  const viewport = useDiagramStore(s => s.viewport)
  const ui = useDiagramStore(s => s.ui)

  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const [layout, setLayout] = useState<LayoutResult>({
    nodes: {}, edges: {}, subgraphs: {},
    bounds: { width: 800, height: 600 },
    collapsedSubgraphIds: new Set(),
  })
  const [animated, setAnimated] = useState(false)
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 })
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)

  // Connect drag state
  const [connectFrom, setConnectFrom] = useState<string | null>(null)
  const [connectLine, setConnectLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)

  // Node drag state — stored in ref so handlers always see fresh value without stale closures
  const dragStateRef = useRef<{
    type: 'node' | 'subgraph'
    id: string
    offsetX: number
    offsetY: number
  } | null>(null)

  // Local layout override for dragged element
  const [draggedPos, setDraggedPos] = useState<{ type: 'node' | 'subgraph'; id: string; x: number; y: number } | null>(null)

  // Keep a ref to the latest layout so event handlers always read fresh layout without needing it in deps
  const layoutRef = useRef<LayoutResult>(layout)
  useEffect(() => { layoutRef.current = layout }, [layout])

  // Pan state
  const panStateRef = useRef<{ startPanX: number; startPanY: number } | null>(null)

  // Track whether layout has been computed at least once
  const layoutReadyRef = useRef(false)

  // Recompute layout when document changes, but not during drag
  useEffect(() => {
    if (dragStateRef.current) return
    let cancelled = false
    setAnimated(true)
    runDagre(document).then(result => {
      if (!cancelled) {
        setLayout(result)
        if (!layoutReadyRef.current) {
          layoutReadyRef.current = true
          setTimeout(() => dispatch({ type: 'FIT_TO_SCREEN' }), 50)
        }
      }
    })
    return () => { cancelled = true }
  }, [document])

  // Merge drag override into layout for rendering — also update connected edge waypoints live
  const displayLayout: LayoutResult = (() => {
    if (!draggedPos) return layout

    if (draggedPos.type === 'node') {
      const nodeId = draggedPos.id
      const baseNode = layout.nodes[nodeId]
      if (!baseNode) return layout

      const movedNode = { ...baseNode, x: draggedPos.x, y: draggedPos.y }
      const newNodes = { ...layout.nodes, [nodeId]: movedNode }

      // Recalculate waypoints for every edge connected to this node
      const newEdges = { ...layout.edges }
      for (const edge of Object.values(document.edges)) {
        if (edge.source !== nodeId && edge.target !== nodeId) continue
        const srcLayout = edge.source === nodeId ? movedNode : layout.nodes[edge.source]
        const tgtLayout = edge.target === nodeId ? movedNode : layout.nodes[edge.target]
        if (!srcLayout || !tgtLayout) continue
        const srcShape = document.nodes[edge.source]?.shape ?? 'rectangle'
        const tgtShape = document.nodes[edge.target]?.shape ?? 'rectangle'
        const startPt = clipPointToNodeBorder(srcLayout.x, srcLayout.y, srcLayout.width, srcLayout.height, srcShape, tgtLayout.x, tgtLayout.y, tgtLayout.x, tgtLayout.y)
        const endPt = clipPointToNodeBorder(tgtLayout.x, tgtLayout.y, tgtLayout.width, tgtLayout.height, tgtShape, srcLayout.x, srcLayout.y, srcLayout.x, srcLayout.y)
        newEdges[edge.id] = { waypoints: [startPt, { x: (startPt.x + endPt.x) / 2, y: (startPt.y + endPt.y) / 2 }, endPt] }
      }

      return { ...layout, nodes: newNodes, edges: newEdges }
    }

    // Subgraph drag — just move the subgraph box visually
    return {
      ...layout,
      subgraphs: {
        ...layout.subgraphs,
        [draggedPos.id]: {
          ...layout.subgraphs[draggedPos.id],
          x: draggedPos.x,
          y: draggedPos.y,
        },
      },
    }
  })()

  // Keep a ref to latest displayLayout for use in stable event handlers
  const displayLayoutRef = useRef<LayoutResult>(displayLayout)
  displayLayoutRef.current = displayLayout

  // Fit to screen
  const fitToScreen = useCallback(() => {
    if (!containerRef.current || layoutRef.current.bounds.width === 0) return
    const { width, height } = containerRef.current.getBoundingClientRect()
    const pad = 60
    const zoomX = (width - pad * 2) / layoutRef.current.bounds.width
    const zoomY = (height - pad * 2) / layoutRef.current.bounds.height
    const z = Math.min(zoomX, zoomY, 2)
    const panX = (width - layoutRef.current.bounds.width * z) / 2
    const panY = (height - layoutRef.current.bounds.height * z) / 2
    dispatch({ type: 'SET_ZOOM', zoom: z })
    dispatch({ type: 'SET_PAN', x: panX, y: panY })
  }, [dispatch])

  useEffect(() => {
    if (viewport.fitRequested > 0) fitToScreen()
  }, [viewport.fitRequested])

  // Container resize observer
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setContainerSize({ width, height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Expose imperative handle
  useImperativeHandle(ref, () => ({
    fitToScreen,
    exportDiagram: (format) => {
      if (!svgRef.current) return
      if (format === 'svg') exportSvg(svgRef.current)
      else exportPng(svgRef.current)
    },
    expandAll: () => {
      for (const sg of Object.values(document.subgraphs)) {
        if (sg.collapsed) dispatch({ type: 'TOGGLE_SUBGRAPH_COLLAPSED', subgraphId: sg.id })
      }
    },
    collapseAll: () => {
      for (const sg of Object.values(document.subgraphs)) {
        if (!sg.collapsed) dispatch({ type: 'TOGGLE_SUBGRAPH_COLLAPSED', subgraphId: sg.id })
      }
    },
  }))

  // Keep a ref to viewport so stable handlers can read it without deps
  const viewportRef = useRef(viewport)
  viewportRef.current = viewport

  const screenToCanvas = useCallback((sx: number, sy: number) => {
    if (!containerRef.current) return { x: 0, y: 0 }
    const rect = containerRef.current.getBoundingClientRect()
    const vp = viewportRef.current
    return {
      x: (sx - rect.left - vp.panX) / vp.zoom,
      y: (sy - rect.top - vp.panY) / vp.zoom,
    }
  }, [])

  // Keep ref to document keys for stable handlers
  const documentRef = useRef(document)
  documentRef.current = document

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return
    // If the click originated inside a portal (context menu, toolbar, popover) don't handle it here
    // Portals render into document.body outside our container, but events still bubble through React's
    // synthetic event system. We check if the native target is outside our container.
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) return

    const { x, y } = screenToCanvas(e.clientX, e.clientY)
    const doc = documentRef.current
    const dl = displayLayoutRef.current
    const hit = hitTest(x, y, dl,
      Object.keys(doc.nodes),
      Object.keys(doc.edges),
      Object.keys(doc.subgraphs)
    )

    setContextMenu(null)

    if (hit.type === 'node') {
      const nodeLayout = dl.nodes[hit.id]
      dragStateRef.current = {
        type: 'node',
        id: hit.id,
        offsetX: x - nodeLayout.x,
        offsetY: y - nodeLayout.y,
      }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)

      if (e.ctrlKey || e.metaKey) {
        dispatch({ type: 'MULTI_SELECT_TOGGLE', id: hit.id })
      } else {
        dispatch({ type: 'SELECT', id: hit.id, elementType: 'node' })
      }
    } else if (hit.type === 'edge') {
      dispatch({ type: 'SELECT', id: hit.id, elementType: 'edge' })
    } else if (hit.type === 'subgraph') {
      const sgLayout = dl.subgraphs[hit.id]
      dragStateRef.current = {
        type: 'subgraph',
        id: hit.id,
        offsetX: x - sgLayout.x,
        offsetY: y - sgLayout.y,
      }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      dispatch({ type: 'SELECT', id: hit.id, elementType: 'subgraph' })
    } else {
      dispatch({ type: 'CLEAR_SELECTION' })
      panStateRef.current = {
        startPanX: viewportRef.current.panX - e.clientX,
        startPanY: viewportRef.current.panY - e.clientY,
      }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
  }, [dispatch, screenToCanvas])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (dragStateRef.current) {
      const { x, y } = screenToCanvas(e.clientX, e.clientY)
      const { type, id, offsetX, offsetY } = dragStateRef.current
      setDraggedPos({ type, id, x: x - offsetX, y: y - offsetY })
    } else if (panStateRef.current) {
      const pan = panStateRef.current
      dispatch({ type: 'SET_PAN', x: pan.startPanX + e.clientX, y: pan.startPanY + e.clientY })
    }

    if (connectFrom) {
      const { x: x2, y: y2 } = screenToCanvas(e.clientX, e.clientY)
      const src = displayLayoutRef.current.nodes[connectFrom]
      if (src) setConnectLine({ x1: src.x, y1: src.y, x2, y2 })
    }
  }, [screenToCanvas, dispatch, connectFrom])

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    const dragged = dragStateRef.current

    if (dragged) {
      setDraggedPos(prev => {
        if (prev) {
          if (prev.type === 'node') {
            dispatch({ type: 'SET_NODE_POSITION', nodeId: prev.id, x: prev.x, y: prev.y })
          }
          // Subgraph position is visual-only for now (dagre controls layout)
          // but we still clear drag state
        }
        return null
      })
      dragStateRef.current = null
    }

    dragStateRef.current = null
    panStateRef.current = null

    if (connectFrom) {
      const { x, y } = screenToCanvas(e.clientX, e.clientY)
      const doc = documentRef.current
      const dl = displayLayoutRef.current
      const hit = hitTest(x, y, dl, Object.keys(doc.nodes), [], [])
      if (hit.type === 'node' && hit.id !== connectFrom) {
        const edge = createEdge(connectFrom, hit.id)
        dispatch({ type: 'ADD_EDGE', edge })
      }
      setConnectFrom(null)
      setConnectLine(null)
    }
  }, [connectFrom, dispatch, screenToCanvas])

  // Scroll wheel zoom toward cursor
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const vp = viewportRef.current
    const delta = e.deltaY < 0 ? 1.1 : 0.9
    const newZoom = Math.min(4, Math.max(0.1, vp.zoom * delta))
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const panX = mx - (mx - vp.panX) * (newZoom / vp.zoom)
    const panY = my - (my - vp.panY) * (newZoom / vp.zoom)
    dispatch({ type: 'SET_ZOOM', zoom: newZoom })
    dispatch({ type: 'SET_PAN', x: panX, y: panY })
  }, [dispatch])

  // Right-click context menu — use mousedown-based close prevention via a flag
  const contextMenuOpenRef = useRef(false)

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const { x, y } = screenToCanvas(e.clientX, e.clientY)
    const doc = documentRef.current
    const dl = displayLayoutRef.current
    const hit = hitTest(x, y, dl,
      Object.keys(doc.nodes),
      Object.keys(doc.edges),
      Object.keys(doc.subgraphs)
    )
    contextMenuOpenRef.current = true
    if (hit.type === 'node') {
      dispatch({ type: 'SELECT', id: hit.id, elementType: 'node' })
      setContextMenu({ type: 'node', id: hit.id, x: e.clientX, y: e.clientY })
    } else if (hit.type === 'edge') {
      dispatch({ type: 'SELECT', id: hit.id, elementType: 'edge' })
      setContextMenu({ type: 'edge', id: hit.id, x: e.clientX, y: e.clientY })
    } else if (hit.type === 'subgraph') {
      dispatch({ type: 'SELECT', id: hit.id, elementType: 'subgraph' })
      setContextMenu({ type: 'subgraph', id: hit.id, x: e.clientX, y: e.clientY })
    } else {
      setContextMenu({ type: 'canvas', x: e.clientX, y: e.clientY })
    }
  }, [dispatch, screenToCanvas])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const { focusedId, selectedType } = selection
        if (!focusedId) return
        if (selectedType === 'node') dispatch({ type: 'DELETE_NODE', nodeId: focusedId })
        if (selectedType === 'edge') dispatch({ type: 'DELETE_EDGE', edgeId: focusedId })
        if (selectedType === 'subgraph') dispatch({ type: 'DELETE_SUBGRAPH', subgraphId: focusedId })
        dispatch({ type: 'CLEAR_SELECTION' })
      }
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: 'UNDO' })
      }
      if ((e.key === 'z' && e.shiftKey && (e.ctrlKey || e.metaKey)) || (e.key === 'y' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault()
        dispatch({ type: 'REDO' })
      }
      if (e.key === 'Escape') {
        dispatch({ type: 'CLEAR_SELECTION' })
        setContextMenu(null)
        setConnectFrom(null)
        setConnectLine(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [selection, dispatch])

  const isDragging = dragStateRef.current !== null || draggedPos !== null
  const isPanning = panStateRef.current !== null
  const isEmpty = Object.keys(document.nodes).length === 0

  const svgContent = renderDocument({
    document,
    layout: displayLayout,
    theme: ui.theme,
    selectedIds: selection.selectedIds,
    focusedId: selection.focusedId,
    animated,
  })

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: ui.theme.background,
        cursor: isPanning ? 'grabbing' : connectFrom ? 'crosshair' : isDragging ? 'grabbing' : 'default',
        touchAction: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      onContextMenu={handleContextMenu}
    >
      {/* Layer 1: Background pattern */}
      <BackgroundLayer
        width={containerSize.width}
        height={containerSize.height}
        pattern={ui.pattern}
        density={ui.patternDensity}
        opacity={ui.patternOpacity}
        isDark={ui.isDark}
      />

      {/* Layer 2: SVG diagram */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          transform: `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <svg
          ref={svgRef as React.RefObject<SVGSVGElement>}
          width={displayLayout.bounds.width}
          height={displayLayout.bounds.height}
          style={{ overflow: 'visible' }}
        >
          {svgContent.props.children}
        </svg>
      </div>

      {/* Connect drag line overlay */}
      {connectLine && (
        <svg
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
          width={containerSize.width}
          height={containerSize.height}
        >
          <line
            x1={connectLine.x1 * viewport.zoom + viewport.panX}
            y1={connectLine.y1 * viewport.zoom + viewport.panY}
            x2={connectLine.x2 * viewport.zoom + viewport.panX}
            y2={connectLine.y2 * viewport.zoom + viewport.panY}
            stroke="var(--accent)"
            strokeWidth={2}
            strokeDasharray="6,4"
          />
        </svg>
      )}

      {/* Anchor buttons on selected node */}
      {selection.focusedId && selection.selectedType === 'node' && displayLayout.nodes[selection.focusedId] && (() => {
        const n = displayLayout.nodes[selection.focusedId!]
        const nodeId = selection.focusedId!
        const anchors = [
          { side: 'top',    sx: n.x * viewport.zoom + viewport.panX,              sy: (n.y - n.height / 2) * viewport.zoom + viewport.panY },
          { side: 'bottom', sx: n.x * viewport.zoom + viewport.panX,              sy: (n.y + n.height / 2) * viewport.zoom + viewport.panY },
          { side: 'left',   sx: (n.x - n.width / 2) * viewport.zoom + viewport.panX, sy: n.y * viewport.zoom + viewport.panY },
          { side: 'right',  sx: (n.x + n.width / 2) * viewport.zoom + viewport.panX, sy: n.y * viewport.zoom + viewport.panY },
        ]
        return (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
            {anchors.map(a => (
              <div
                key={a.side}
                title="Drag to connect"
                style={{
                  position: 'absolute',
                  left: a.sx - 8,
                  top: a.sy - 8,
                  width: 16, height: 16,
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  border: '2px solid white',
                  cursor: 'crosshair',
                  pointerEvents: 'auto',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, color: 'white', fontWeight: 700,
                }}
                onPointerDown={e => {
                  e.stopPropagation()
                  setConnectFrom(nodeId)
                }}
              >+</div>
            ))}
          </div>
        )
      })()}

      {/* Empty state */}
      {isEmpty && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', color: 'var(--text-secondary)', gap: 8,
        }}>
          <svg width={64} height={64} viewBox="0 0 64 64" fill="none">
            <rect x={8} y={8} width={48} height={48} rx={8} stroke="currentColor" strokeWidth={2} strokeDasharray="6,3" opacity={0.4} />
            <text x={32} y={38} textAnchor="middle" fontSize={24} fill="currentColor" opacity={0.4}>⊡</text>
          </svg>
          <div style={{ fontSize: 14, opacity: 0.6 }}>Start typing Mermaid code on the left</div>
          <div style={{ fontSize: 12, opacity: 0.4 }}>or right-click to add a node</div>
        </div>
      )}

      {/* Floating controls */}
      <DiagramControls />

      {/* Minimap */}
      <Minimap
        document={document}
        layout={displayLayout}
        theme={ui.theme}
        viewport={{ zoom: viewport.zoom, panX: viewport.panX, panY: viewport.panY }}
        containerSize={containerSize}
        onJump={(x, y) => {
          const { width, height } = containerSize
          dispatch({ type: 'SET_PAN', x: width / 2 - x * viewport.zoom, y: height / 2 - y * viewport.zoom })
        }}
      />

      {/* Element toolbar */}
      <ElementToolbar
        layout={displayLayout}
        canvasRef={containerRef}
        zoom={viewport.zoom}
        panX={viewport.panX}
        panY={viewport.panY}
        onGoToCode={onGoToCode}
      />

      {/* Context menus */}
      {contextMenu && (
        <>
          {contextMenu.type === 'canvas' && (
            <CanvasContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)} />
          )}
          {contextMenu.type === 'node' && contextMenu.id && (
            <NodeContextMenu nodeId={contextMenu.id} x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)} onGoToCode={onGoToCode} />
          )}
          {contextMenu.type === 'edge' && contextMenu.id && (
            <EdgeContextMenu edgeId={contextMenu.id} x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)} onGoToCode={onGoToCode} />
          )}
          {contextMenu.type === 'subgraph' && contextMenu.id && (
            <SubgraphContextMenu subgraphId={contextMenu.id} x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)} onGoToCode={onGoToCode} />
          )}
        </>
      )}
    </div>
  )
})
