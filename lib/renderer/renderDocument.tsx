'use client'

import React from 'react'
import type { DocumentModel, LayoutResult } from '@/lib/document/types'
import type { Theme } from '@/lib/theme/themes'
import { NodeShape } from './nodes/NodeShapes'
import { EdgePath } from './edges/EdgePath'
import { ArrowMarkers } from './edges/ArrowMarkers'
import { SubgraphContainer } from './subgraphs/SubgraphContainer'

interface Props {
  document: DocumentModel
  layout: LayoutResult
  theme: Theme
  selectedIds: Set<string>
  focusedId: string | null
  animated?: boolean
}

export function renderDocument({ document: doc, layout, theme, selectedIds, focusedId, animated }: Props) {
  const hasSelection = selectedIds.size > 0 || focusedId !== null
  const collapsed = layout.collapsedSubgraphIds ?? new Set<string>()

  // Set of node IDs that belong to a collapsed subgraph — these should not be rendered
  const hiddenNodeIds = new Set<string>()
  for (const sg of Object.values(doc.subgraphs)) {
    if (collapsed.has(sg.id)) {
      for (const childId of sg.childIds) {
        hiddenNodeIds.add(childId)
      }
    }
  }

  // An edge is visible if:
  //   - it has a computed layout (runDagre produced waypoints for it), AND
  //   - it is NOT an internal edge (both endpoints hidden inside the same collapsed subgraph)
  // Edges that cross a collapsed subgraph boundary are rerouted by runDagre and DO have layout entries.
  const visibleEdgeIds = new Set<string>()
  for (const edge of Object.values(doc.edges)) {
    // Both endpoints hidden → internal edge of a collapsed subgraph → skip
    if (hiddenNodeIds.has(edge.source) && hiddenNodeIds.has(edge.target)) continue
    // Edge has no layout (dagre skipped it entirely) → skip
    if (!layout.edges[edge.id]) continue
    visibleEdgeIds.add(edge.id)
  }

  // Find edges connected to focused node (for highlight)
  const highlightedEdgeIds = new Set<string>()
  if (focusedId) {
    for (const edge of Object.values(doc.edges)) {
      if (edge.source === focusedId || edge.target === focusedId) {
        highlightedEdgeIds.add(edge.id)
      }
    }
  }

  const nodeList = Object.values(doc.nodes)
  const edgeList = Object.values(doc.edges)
  const subgraphList = Object.values(doc.subgraphs)

  return (
    <svg
      width={layout.bounds.width}
      height={layout.bounds.height}
      style={{ overflow: 'visible', display: 'block' }}
    >
      <ArrowMarkers theme={theme} />

      {/* Subgraphs first (background) */}
      {subgraphList.map(sg => {
        const sgLayout = layout.subgraphs[sg.id]
        if (!sgLayout) return null
        const isSelected = selectedIds.has(sg.id)
        const isDimmed = hasSelection && !isSelected && focusedId !== sg.id

        return (
          <SubgraphContainer
            key={sg.id}
            subgraph={sg}
            layout={sgLayout}
            theme={theme}
            selected={isSelected}
            dimmed={isDimmed}
            collapsed={collapsed.has(sg.id)}
          />
        )
      })}

      {/* Edges — only visible ones */}
      {edgeList.map((edge, i) => {
        if (!visibleEdgeIds.has(edge.id)) return null
        const edgeLayout = layout.edges[edge.id]
        if (!edgeLayout) return null
        const isSelected = selectedIds.has(edge.id) || highlightedEdgeIds.has(edge.id)
        const isDimmed = hasSelection && !isSelected && !selectedIds.has(edge.source) && !selectedIds.has(edge.target)
        return (
          <EdgePath
            key={edge.id}
            edge={edge}
            waypoints={edgeLayout.waypoints}
            theme={theme}
            selected={isSelected}
            dimmed={isDimmed}
            animated={animated}
            index={i}
          />
        )
      })}

      {/* Nodes — skip hidden ones (children of collapsed subgraphs) */}
      {nodeList.map((node, i) => {
        if (hiddenNodeIds.has(node.id)) return null
        const nodeLayout = layout.nodes[node.id]
        if (!nodeLayout) return null
        return (
          <NodeShape
            key={node.id}
            node={node}
            layout={nodeLayout}
            theme={theme}
            selected={selectedIds.has(node.id)}
            dimmed={hasSelection && !selectedIds.has(node.id) && focusedId !== node.id}
            animated={animated}
            index={i}
          />
        )
      })}
    </svg>
  )
}
