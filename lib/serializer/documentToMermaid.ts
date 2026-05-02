import type { DocumentModel, DiagramNode, DiagramEdge, DiagramSubgraph } from '@/lib/document/types'

function nodeShapeOpen(shape: DiagramNode['shape']): string {
  switch (shape) {
    case 'rectangle': return '['
    case 'rounded-rectangle': return '('
    case 'stadium': return '(['
    case 'circle': return '(('
    case 'double-circle': return '((('
    case 'diamond': return '{'
    case 'hexagon': return '{{'
    case 'parallelogram': return '[/'
    case 'parallelogram-alt': return '[\\'
    case 'trapezoid': return '[/'
    case 'trapezoid-alt': return '[\\'
    case 'cylinder': return '[('
    case 'subroutine': return '[['
    case 'asymmetric': return '>'
    case 'lean-right': return '[/'
    case 'lean-left': return '[\\'
    default: return '['
  }
}

function nodeShapeClose(shape: DiagramNode['shape']): string {
  switch (shape) {
    case 'rectangle': return ']'
    case 'rounded-rectangle': return ')'
    case 'stadium': return '])'
    case 'circle': return '))'
    case 'double-circle': return ')))'
    case 'diamond': return '}'
    case 'hexagon': return '}}'
    case 'parallelogram': return '/]'
    case 'parallelogram-alt': return '\\]'
    case 'trapezoid': return '\\]'
    case 'trapezoid-alt': return '/]'
    case 'cylinder': return ')]'
    case 'subroutine': return ']]'
    case 'asymmetric': return ']'
    case 'lean-right': return '/]'
    case 'lean-left': return '\\]'
    default: return ']'
  }
}

function edgeConnector(edge: DiagramEdge): string {
  const { look, arrowType } = edge.style
  let connector = '-->'
  if (look === 'thick') connector = '==>'
  else if (look === 'dashed' || (edge.style.dash && edge.style.dash.length > 0)) connector = '-.->'
  else if (arrowType === 'none') connector = '---'
  else if (arrowType === 'cross') connector = '--x'
  else if (arrowType === 'circle') connector = '--o'
  else connector = '-->'
  return connector
}

function serializeNode(node: DiagramNode): string {
  const open = nodeShapeOpen(node.shape)
  const close = nodeShapeClose(node.shape)
  const label = node.label.replace(/"/g, "'")
  return `  ${node.id}${open}"${label}"${close}`
}

function serializeEdge(edge: DiagramEdge): string {
  const conn = edgeConnector(edge)
  const label = edge.label ? `|"${edge.label.replace(/"/g, "'")}"|` : ''
  return `  ${edge.source} ${conn}${label} ${edge.target}`
}

function serializeSubgraph(sg: DiagramSubgraph, doc: DocumentModel, indent = ''): string[] {
  const lines: string[] = []
  lines.push(`${indent}subgraph ${sg.id} ["${sg.label}"]`)
  for (const childId of sg.childIds) {
    const node = doc.nodes[childId]
    if (node) {
      const open = nodeShapeOpen(node.shape)
      const close = nodeShapeClose(node.shape)
      lines.push(`${indent}  ${node.id}${open}"${node.label}"${close}`)
    }
    const nestedSg = doc.subgraphs[childId]
    if (nestedSg) {
      lines.push(...serializeSubgraph(nestedSg, doc, indent + '  '))
    }
  }
  lines.push(`${indent}end`)
  return lines
}

export function documentToMermaid(doc: DocumentModel): string {
  const lines: string[] = []
  const dir = doc.metadata.direction === 'TD' ? 'TD' : doc.metadata.direction
  lines.push(`flowchart ${dir}`)

  // Subgraphs first
  for (const sg of Object.values(doc.subgraphs)) {
    lines.push(...serializeSubgraph(sg, doc))
  }

  // Root nodes (not in any subgraph)
  const inSubgraph = new Set(Object.values(doc.subgraphs).flatMap(sg => sg.childIds))
  for (const nodeId of doc.rootIds) {
    if (!inSubgraph.has(nodeId) && doc.nodes[nodeId]) {
      lines.push(serializeNode(doc.nodes[nodeId]))
    }
  }

  // Edges
  for (const edge of Object.values(doc.edges)) {
    lines.push(serializeEdge(edge))
  }

  // Style directives
  for (const node of Object.values(doc.nodes)) {
    const s = node.style
    const styleParts: string[] = []
    if (s.background) styleParts.push(`fill:${s.background}`)
    if (s.borderColor) styleParts.push(`stroke:${s.borderColor}`)
    if (s.textColor) styleParts.push(`color:${s.textColor}`)
    if (s.borderWidth) styleParts.push(`stroke-width:${s.borderWidth}px`)
    if (styleParts.length > 0) lines.push(`  style ${node.id} ${styleParts.join(',')}`)
  }

  // linkStyle directives
  const edgeList = Object.values(doc.edges)
  edgeList.forEach((edge, i) => {
    const s = edge.style
    const styleParts: string[] = []
    if (s.color) styleParts.push(`stroke:${s.color}`)
    if (s.thickness) styleParts.push(`stroke-width:${s.thickness}px`)
    if (styleParts.length > 0) lines.push(`  linkStyle ${i} ${styleParts.join(',')}`)
  })

  return lines.join('\n')
}
