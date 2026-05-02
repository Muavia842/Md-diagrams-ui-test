import type { DocumentModel, LayoutResult, LayoutNode, LayoutEdge } from '@/lib/document/types'
import type { NodeShape } from '@/lib/document/types'

// Find where the line from (px,py) toward (qx,qy) exits the node bounding box.
// Returns the intersection point on the node border.
export function clipPointToNodeBorder(
  nodeX: number, nodeY: number, nodeW: number, nodeH: number,
  shape: NodeShape,
  fromX: number, fromY: number,   // point outside (or center of) the node
  towardX: number, towardY: number // direction: the waypoint just outside
): { x: number; y: number } {
  const hw = nodeW / 2
  const hh = nodeH / 2

  // Direction from node center toward the next waypoint
  const dx = towardX - nodeX
  const dy = towardY - nodeY
  if (dx === 0 && dy === 0) return { x: nodeX, y: nodeY }

  // For diamond shape, intersect with the rotated diamond edges
  if (shape === 'diamond') {
    // Diamond vertices: top(nodeX, nodeY-hh), right(nodeX+hw, nodeY), bottom(nodeX, nodeY+hh), left(nodeX-hw, nodeY)
    const verts = [
      { x: nodeX, y: nodeY - hh },
      { x: nodeX + hw, y: nodeY },
      { x: nodeX, y: nodeY + hh },
      { x: nodeX - hw, y: nodeY },
    ]
    let best: { x: number; y: number } | null = null
    let bestT = Infinity
    for (let i = 0; i < 4; i++) {
      const a = verts[i]
      const b = verts[(i + 1) % 4]
      const r = segmentIntersectParam(nodeX, nodeY, towardX, towardY, a.x, a.y, b.x, b.y)
      if (r !== null && r >= 0 && r < bestT) {
        bestT = r
        best = { x: nodeX + r * (towardX - nodeX), y: nodeY + r * (towardY - nodeY) }
      }
    }
    return best ?? { x: nodeX, y: nodeY }
  }

  // For circle/double-circle: intersect ray with circle
  if (shape === 'circle' || shape === 'double-circle') {
    const r = Math.min(hw, hh)
    const len = Math.sqrt(dx * dx + dy * dy)
    return { x: nodeX + (dx / len) * r, y: nodeY + (dy / len) * r }
  }

  // For stadium/rounded-rectangle and other shapes: use rectangular bbox clip
  // Find which face of the rectangle the ray exits through
  const tRight  = dx > 0 ? hw / dx : Infinity
  const tLeft   = dx < 0 ? -hw / dx : Infinity
  const tBottom = dy > 0 ? hh / dy : Infinity
  const tTop    = dy < 0 ? -hh / dy : Infinity

  const t = Math.min(
    dx > 0 ? tRight : tLeft,
    dy > 0 ? tBottom : tTop,
  )

  return { x: nodeX + dx * t, y: nodeY + dy * t }
}

// Find parameter t where ray (x1+t*dx1, y1+t*dy1) intersects segment (x3,y3)-(x4,y4)
function segmentIntersectParam(
  x1: number, y1: number, x2: number, y2: number,
  x3: number, y3: number, x4: number, y4: number
): number | null {
  const dx1 = x2 - x1, dy1 = y2 - y1
  const dx2 = x4 - x3, dy2 = y4 - y3
  const denom = dx1 * dy2 - dy1 * dx2
  if (Math.abs(denom) < 1e-10) return null
  const t = ((x3 - x1) * dy2 - (y3 - y1) * dx2) / denom
  const u = ((x3 - x1) * dy1 - (y3 - y1) * dx1) / denom
  if (t >= 0 && u >= 0 && u <= 1) return t
  return null
}

// Mermaid uses trebuchet ms ~7.2px/char at 14px. We approximate with 7.5px.
function estimateTextWidth(text: string): number {
  return Math.max(text.length * 7.5, 16)
}

// Matches Mermaid v10/v11 node sizing (flowchart renderer).
// Mermaid adds 14px padding each side horizontally, minimum 60px wide.
// Default rect height is 34px (14px top+bottom padding on 14px text line).
function measureNode(label: string, shape: string): { width: number; height: number } {
  const textW = estimateTextWidth(label)
  const padH = 14   // Mermaid: padding each side
  let width = Math.max(textW + padH * 2, 60)
  let height = 34

  switch (shape) {
    case 'diamond': {
      // Mermaid: diamond bounding box = 2 * (w/2 + padding), height = roughly 0.5 * width
      width = Math.max(width * 1.3, 72)
      height = Math.max(width * 0.55, 44)
      break
    }
    case 'circle':
    case 'double-circle': {
      const s = Math.max(textW + 40, 56)
      width = s; height = s
      break
    }
    case 'stadium':
    case 'rounded-rectangle':
      height = 34
      break
    case 'cylinder':
      height = 46
      break
    case 'hexagon':
      width = Math.max(width + 28, 70)
      height = 36
      break
    case 'subroutine':
      height = 34
      break
  }
  return { width, height }
}

export async function runDagre(doc: DocumentModel): Promise<LayoutResult> {
  const dagre = await import('dagre')
  const g = new dagre.graphlib.Graph({ compound: true, multigraph: true })

  const dir = doc.metadata.direction
  g.setGraph({ rankdir: dir, nodesep: 50, ranksep: 50, edgesep: 10, marginx: 20, marginy: 20 })
  g.setDefaultEdgeLabel(() => ({}))

  // Build a map: nodeId → which collapsed subgraph contains it (if any)
  // A node inside a collapsed subgraph is represented by the subgraph itself in the layout
  const collapsedSubgraphIds = new Set<string>()
  const nodeToCollapsedSg = new Map<string, string>() // nodeId → sgId

  for (const sg of Object.values(doc.subgraphs)) {
    if (sg.collapsed) {
      collapsedSubgraphIds.add(sg.id)
      for (const childId of sg.childIds) {
        nodeToCollapsedSg.set(childId, sg.id)
      }
    }
  }

  // Add all normal (non-collapsed-child) nodes to dagre
  for (const node of Object.values(doc.nodes)) {
    // Skip nodes that are inside a collapsed subgraph — they won't appear in layout
    if (nodeToCollapsedSg.has(node.id)) continue
    const { width, height } = measureNode(node.label, node.shape)
    if (node.fixedPosition) {
      g.setNode(node.id, { width, height, label: node.id, x: node.fixedPosition.x, y: node.fixedPosition.y })
    } else {
      g.setNode(node.id, { width, height, label: node.id })
    }
  }

  // Add collapsed subgraphs as single placeholder nodes (fixed size)
  const COLLAPSED_W = 160
  const COLLAPSED_H = 48
  for (const sg of Object.values(doc.subgraphs)) {
    if (sg.collapsed) {
      g.setNode(sg.id, { width: COLLAPSED_W, height: COLLAPSED_H, label: sg.id })
    }
  }

  // Add expanded subgraph containers
  for (const sg of Object.values(doc.subgraphs)) {
    if (!sg.collapsed) {
      g.setNode(sg.id, { label: sg.id })
      for (const childId of sg.childIds) {
        if (doc.nodes[childId]) g.setParent(childId, sg.id)
      }
    }
  }

  // Add edges — reroute edges whose endpoint is inside a collapsed subgraph
  const addedEdges = new Set<string>()
  for (const edge of Object.values(doc.edges)) {
    const srcDagre = nodeToCollapsedSg.get(edge.source) ?? edge.source
    const tgtDagre = nodeToCollapsedSg.get(edge.target) ?? edge.target
    // Skip self-loops on collapsed subgraph (both endpoints collapse to same sg)
    if (srcDagre === tgtDagre) continue
    // Skip if either endpoint node doesn't exist in dagre (removed)
    if (!g.hasNode(srcDagre) || !g.hasNode(tgtDagre)) continue
    const syntheticId = `${srcDagre}→${tgtDagre}__${edge.id}`
    if (addedEdges.has(syntheticId)) continue
    addedEdges.add(syntheticId)
    g.setEdge(srcDagre, tgtDagre, { id: edge.id, srcDagre, tgtDagre }, syntheticId)
  }

  dagre.layout(g)

  const nodes: Record<string, LayoutNode> = {}
  const edges: Record<string, LayoutEdge> = {}
  const subgraphs: Record<string, LayoutNode> = {}

  for (const nodeId of g.nodes()) {
    const n = g.node(nodeId)
    if (!n) continue
    if (doc.nodes[nodeId]) {
      const docNode = doc.nodes[nodeId]
      if (docNode.fixedPosition) {
        nodes[nodeId] = { x: docNode.fixedPosition.x, y: docNode.fixedPosition.y, width: n.width, height: n.height }
      } else {
        nodes[nodeId] = { x: n.x, y: n.y, width: n.width, height: n.height }
      }
    } else if (doc.subgraphs[nodeId]) {
      subgraphs[nodeId] = { x: n.x, y: n.y, width: n.width ?? 100, height: n.height ?? 60 }
    }
  }

  // Resolve a dagre node id to its layout rect (node or collapsed subgraph)
  function getLayout(dagreId: string): LayoutNode | undefined {
    return nodes[dagreId] ?? subgraphs[dagreId]
  }

  function getShape(dagreId: string): NodeShape {
    return doc.nodes[dagreId]?.shape ?? 'rectangle'
  }

  for (const e of g.edges()) {
    const edgeData = g.edge(e)
    const edgeId: string = (edgeData as any)?.id ?? `${e.v}-${e.w}`
    const points: { x: number; y: number }[] = edgeData?.points ?? []
    const srcLayout = getLayout(e.v)
    const tgtLayout = getLayout(e.w)
    const srcShape = getShape(e.v)
    const tgtShape = getShape(e.w)

    if (!srcLayout || !tgtLayout) continue

    if (points.length === 0) {
      const startPt = clipPointToNodeBorder(srcLayout.x, srcLayout.y, srcLayout.width, srcLayout.height, srcShape, tgtLayout.x, tgtLayout.y, tgtLayout.x, tgtLayout.y)
      const endPt   = clipPointToNodeBorder(tgtLayout.x, tgtLayout.y, tgtLayout.width, tgtLayout.height, tgtShape, srcLayout.x, srcLayout.y, srcLayout.x, srcLayout.y)
      edges[edgeId] = { waypoints: [startPt, { x: (startPt.x + endPt.x) / 2, y: (startPt.y + endPt.y) / 2 }, endPt] }
    } else {
      let waypoints = points.map((p: any) => ({ x: p.x, y: p.y }))
      if (waypoints.length >= 2) {
        waypoints[0] = clipPointToNodeBorder(srcLayout.x, srcLayout.y, srcLayout.width, srcLayout.height, srcShape, waypoints[1].x, waypoints[1].y, waypoints[1].x, waypoints[1].y)
        waypoints[waypoints.length - 1] = clipPointToNodeBorder(tgtLayout.x, tgtLayout.y, tgtLayout.width, tgtLayout.height, tgtShape, waypoints[waypoints.length - 2].x, waypoints[waypoints.length - 2].y, waypoints[waypoints.length - 2].x, waypoints[waypoints.length - 2].y)
      }
      if (waypoints.length === 2) {
        waypoints = [waypoints[0], { x: (waypoints[0].x + waypoints[1].x) / 2, y: (waypoints[0].y + waypoints[1].y) / 2 }, waypoints[1]]
      }
      edges[edgeId] = { waypoints }
    }
  }

  // Fallback: edges not in dagre output (e.g. both endpoints visible but dagre missed them)
  for (const edge of Object.values(doc.edges)) {
    if (edges[edge.id]) continue
    const srcDagreId = nodeToCollapsedSg.get(edge.source) ?? edge.source
    const tgtDagreId = nodeToCollapsedSg.get(edge.target) ?? edge.target
    if (srcDagreId === tgtDagreId) continue
    const src = getLayout(srcDagreId)
    const tgt = getLayout(tgtDagreId)
    if (!src || !tgt) continue
    const startPt = clipPointToNodeBorder(src.x, src.y, src.width, src.height, getShape(srcDagreId), tgt.x, tgt.y, tgt.x, tgt.y)
    const endPt   = clipPointToNodeBorder(tgt.x, tgt.y, tgt.width, tgt.height, getShape(tgtDagreId), src.x, src.y, src.x, src.y)
    edges[edge.id] = { waypoints: [startPt, { x: (startPt.x + endPt.x) / 2, y: (startPt.y + endPt.y) / 2 }, endPt] }
  }

  // Compute bounds
  let maxX = 0, maxY = 0
  for (const n of Object.values(nodes)) {
    maxX = Math.max(maxX, n.x + n.width / 2)
    maxY = Math.max(maxY, n.y + n.height / 2)
  }
  for (const sg of Object.values(subgraphs)) {
    maxX = Math.max(maxX, sg.x + sg.width / 2)
    maxY = Math.max(maxY, sg.y + sg.height / 2)
  }

  return { nodes, edges, subgraphs, bounds: { width: maxX + 60, height: maxY + 60 }, collapsedSubgraphIds }
}
