import type { LayoutResult } from '@/lib/document/types'

export type HitTarget =
  | { type: 'node'; id: string }
  | { type: 'edge'; id: string }
  | { type: 'subgraph'; id: string }
  | { type: 'canvas' }

function dist2(x1: number, y1: number, x2: number, y2: number) {
  return (x1 - x2) ** 2 + (y1 - y2) ** 2
}

function pointToSegmentDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return dist2(px, py, ax, ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
  return dist2(px, py, ax + t * dx, ay + t * dy)
}

export function hitTest(
  canvasX: number,
  canvasY: number,
  layout: LayoutResult,
  nodeOrder: string[],
  edgeOrder: string[],
  subgraphOrder: string[]
): HitTarget {
  // Nodes first (highest priority)
  for (const nodeId of [...nodeOrder].reverse()) {
    const n = layout.nodes[nodeId]
    if (!n) continue
    const halfW = n.width / 2 + 4
    const halfH = n.height / 2 + 4
    if (canvasX >= n.x - halfW && canvasX <= n.x + halfW &&
        canvasY >= n.y - halfH && canvasY <= n.y + halfH) {
      return { type: 'node', id: nodeId }
    }
  }

  // Edges (check proximity to path segments)
  for (const edgeId of edgeOrder) {
    const e = layout.edges[edgeId]
    if (!e || e.waypoints.length < 2) continue
    for (let i = 0; i < e.waypoints.length - 1; i++) {
      const a = e.waypoints[i], b = e.waypoints[i + 1]
      const d2 = pointToSegmentDist2(canvasX, canvasY, a.x, a.y, b.x, b.y)
      if (d2 < 64) return { type: 'edge', id: edgeId } // within 8px
    }
  }

  // Subgraphs
  for (const sgId of subgraphOrder) {
    const sg = layout.subgraphs[sgId]
    if (!sg) continue
    if (canvasX >= sg.x - sg.width / 2 && canvasX <= sg.x + sg.width / 2 &&
        canvasY >= sg.y - sg.height / 2 && canvasY <= sg.y + sg.height / 2) {
      return { type: 'subgraph', id: sgId }
    }
  }

  return { type: 'canvas' }
}
