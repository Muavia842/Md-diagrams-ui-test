import type { DocumentModel, DiagramNode, DiagramEdge, DiagramSubgraph, NodeShape, DiagramDirection } from '@/lib/document/types'

function detectDirection(source: string): DiagramDirection {
  const match = source.match(/(?:flowchart|graph)\s+(TD|TB|LR|RL|BT)/i)
  if (!match) return 'TD'
  const d = match[1].toUpperCase()
  return d === 'TB' ? 'TD' : d as DiagramDirection
}

// Parse a single node token like A[label], A((label)), A{label}, A([label]) etc.
// Returns { id, label, shape }
function parseNodeToken(token: string): { id: string; label: string; shape: NodeShape } | null {
  token = token.trim()
  if (!token) return null

  // Order matters — most specific first
  const patterns: Array<[RegExp, NodeShape]> = [
    [/^([\w]+)\(\(\((.+?)\)\)\)$/, 'double-circle'],
    [/^([\w]+)\(\((.+?)\)\)$/, 'circle'],
    [/^([\w]+)\(\[(.+?)\]\)$/, 'stadium'],
    [/^([\w]+)\[\[(.+?)\]\]$/, 'subroutine'],
    [/^([\w]+)\[\((.+?)\)\]$/, 'cylinder'],
    [/^([\w]+)\{\{(.+?)\}\}$/, 'hexagon'],
    [/^([\w]+)\{(.+?)\}$/, 'diamond'],
    [/^([\w]+)\[\/(.+?)\/\]$/, 'parallelogram'],
    [/^([\w]+)\[\\(.+?)\\\]$/, 'parallelogram-alt'],
    [/^([\w]+)\[\/(.+?)\\\]$/, 'trapezoid'],
    [/^([\w]+)\[\\(.+?)\/\]$/, 'trapezoid-alt'],
    [/^([\w]+)\[(.+?)\]$/, 'rectangle'],
    [/^([\w]+)\((.+?)\)$/, 'rounded-rectangle'],
    [/^([\w]+)>(.+?)\]$/, 'asymmetric'],
    // bare id — no brackets
    [/^([\w]+)$/, 'rectangle'],
  ]

  for (const [re, shape] of patterns) {
    const m = token.match(re)
    if (m) {
      const id = m[1]
      const label = m[2] !== undefined ? m[2].replace(/^["']|["']$/g, '').trim() : id
      return { id, label: label || id, shape }
    }
  }
  return null
}

// Parse edge connector: returns { arrowType, look, dash }
function parseConnector(conn: string) {
  let arrowType: DiagramEdge['style']['arrowType'] = 'point'
  let look: DiagramEdge['style']['look'] = 'classic'
  let dash: number[] | undefined

  if (conn.includes('x')) arrowType = 'cross'
  else if (conn.includes('o')) arrowType = 'circle'
  else if (conn === '---' || conn === '--') arrowType = 'none'
  else arrowType = 'point'

  if (conn.includes('=')) { look = 'thick' }
  else if (conn.includes('.')) { look = 'dashed'; dash = [4, 4] }
  else look = 'classic'

  return { arrowType, look, dash }
}

let _edgeCounter = 0

export function parseMermaidSource(source: string): DocumentModel {
  _edgeCounter = 0

  const nodes: Record<string, DiagramNode> = {}
  const edges: Record<string, DiagramEdge> = {}
  const subgraphs: Record<string, DiagramSubgraph> = {}
  const rootIds: string[] = []

  const direction = detectDirection(source)
  const subgraphStack: string[] = []
  const nodeStyleMap: Record<string, Record<string, string>> = {}
  const linkStyleMap: Record<number, Record<string, string>> = {}

  function ensureNode(id: string, label: string, shape: NodeShape): DiagramNode {
    if (!nodes[id]) {
      nodes[id] = { id, label, shape, style: {} }
    } else {
      // Update label/shape only if this isn't just a bare ref
      if (label !== id) nodes[id].label = label
      if (shape !== 'rectangle' || !nodes[id].shape) nodes[id].shape = shape
    }
    return nodes[id]
  }

  function registerNode(id: string) {
    const inSg = subgraphStack.length > 0
    if (inSg) {
      const sgId = subgraphStack[subgraphStack.length - 1]
      if (!subgraphs[sgId].childIds.includes(id)) subgraphs[sgId].childIds.push(id)
    } else {
      if (!rootIds.includes(id)) rootIds.push(id)
    }
  }

  function parseStyleStr(s: string): Record<string, string> {
    const out: Record<string, string> = {}
    s.split(',').forEach(part => {
      const idx = part.indexOf(':')
      if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim()
    })
    return out
  }

  const lines = source.split('\n')

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('%%')) continue
    if (line.startsWith('flowchart') || line.startsWith('graph')) continue
    if (line.startsWith('classDef') || line.startsWith('class ')) continue

    // style directive
    const styleMatch = line.match(/^style\s+([\w]+)\s+(.+)$/)
    if (styleMatch) {
      nodeStyleMap[styleMatch[1]] = parseStyleStr(styleMatch[2])
      continue
    }

    // linkStyle directive
    const linkStyleMatch = line.match(/^linkStyle\s+(\d+)\s+(.+)$/)
    if (linkStyleMatch) {
      linkStyleMap[parseInt(linkStyleMatch[1])] = parseStyleStr(linkStyleMatch[2])
      continue
    }

    // subgraph
    const sgMatch = line.match(/^subgraph\s+([\w]+)(?:\s+\[["']?(.+?)["']?\])?$/)
    if (sgMatch) {
      const sgId = sgMatch[1]
      const sgLabel = sgMatch[2] ?? sgMatch[1]
      if (!subgraphs[sgId]) {
        subgraphs[sgId] = { id: sgId, label: sgLabel, childIds: [], style: {}, collapsed: false }
      }
      subgraphStack.push(sgId)
      continue
    }

    if (line === 'end') {
      subgraphStack.pop()
      continue
    }

    // direction override inside subgraph
    if (/^(TD|TB|LR|RL|BT)$/.test(line)) continue

    // Try to parse as edge line — look for an edge connector pattern
    // Mermaid edge format: SRC [CONNECTOR [|LABEL|]] TGT
    // The connector can be: --> --- -.- ==> --x --o -.-> ===
    // We parse left-to-right, accumulating chains: A --> B --> C
    const edgeParsed = tryParseEdgeLine(line)
    if (edgeParsed) {
      for (const { src, tgt, connector, label } of edgeParsed) {
        const srcNode = ensureNode(src.id, src.label, src.shape)
        const tgtNode = ensureNode(tgt.id, tgt.label, tgt.shape)
        registerNode(src.id)
        registerNode(tgt.id)
        const { arrowType, look, dash } = parseConnector(connector)
        const edgeId = `e${_edgeCounter++}`
        edges[edgeId] = {
          id: edgeId,
          source: src.id,
          target: tgt.id,
          label: label || undefined,
          style: { arrowType, look, ...(dash ? { dash } : {}) },
        }
      }
      continue
    }

    // Standalone node definition
    const nodeRef = parseNodeToken(line.replace(/;$/, ''))
    if (nodeRef && /^\w+$/.test(nodeRef.id)) {
      ensureNode(nodeRef.id, nodeRef.label, nodeRef.shape)
      registerNode(nodeRef.id)
    }
  }

  // Apply style overrides
  for (const [nodeId, styles] of Object.entries(nodeStyleMap)) {
    if (nodes[nodeId]) {
      if (styles.fill) nodes[nodeId].style.background = styles.fill
      if (styles.stroke) nodes[nodeId].style.borderColor = styles.stroke
      if (styles.color) nodes[nodeId].style.textColor = styles.color
      if (styles['stroke-width']) nodes[nodeId].style.borderWidth = parseFloat(styles['stroke-width'])
    }
  }

  const edgeList = Object.values(edges)
  for (const [idxStr, styles] of Object.entries(linkStyleMap)) {
    const i = parseInt(idxStr)
    if (edgeList[i]) {
      if (styles.stroke) edgeList[i].style.color = styles.stroke
      if (styles['stroke-width']) edgeList[i].style.thickness = parseFloat(styles['stroke-width'])
    }
  }

  return { nodes, edges, subgraphs, rootIds, metadata: { diagramType: 'flowchart', direction }, rawSource: source }
}

interface EdgeSegment {
  src: { id: string; label: string; shape: NodeShape }
  tgt: { id: string; label: string; shape: NodeShape }
  connector: string
  label: string
}

// Tokenize a line into node-token / connector / edge-label parts
function tryParseEdgeLine(line: string): EdgeSegment[] | null {
  // Edge connector pattern — captures various mermaid connector styles
  // We tokenize the line by splitting on connectors
  // The connector regex needs to be flexible
  const CONNECTOR_RE = /(-{1,3}(?:\.{1,2}-{0,2})?>{0,1}|={2,3}>{0,1}|--?[xo]|-{1,3})/

  // Full line tokenizer: split into [nodeToken, connector, ?label, nodeToken, ...]
  // Strategy: scan left to right, detect connectors
  const segments = tokenizeEdgeLine(line)
  if (!segments || segments.length < 2) return null

  const result: EdgeSegment[] = []
  for (let i = 0; i < segments.length - 1; i++) {
    const srcTok = segments[i].node
    const tgtTok = segments[i + 1].node
    const connector = segments[i + 1].connector ?? '-->'
    const label = segments[i + 1].edgeLabel ?? ''

    const src = parseNodeToken(srcTok)
    const tgt = parseNodeToken(tgtTok)
    if (!src || !tgt) return null

    result.push({ src, tgt, connector, label })
  }

  return result.length > 0 ? result : null
}

interface LineSegment {
  node: string
  connector?: string
  edgeLabel?: string
}

// Tokenize: "A[Start] --> B{Decision} -->|Yes| C" → [{node:"A[Start]"},{connector:"-->",node:"B{Decision}"},{connector:"-->",label:"Yes",node:"C"}]
function tokenizeEdgeLine(line: string): LineSegment[] | null {
  // This regex matches the full structure step by step
  // A node token can contain brackets/braces/parens
  // We'll use a state machine approach

  // First check: does this line contain any edge connector?
  if (!/-{1,3}>?|={2,3}>?|--[xo]/.test(line)) return null

  const result: LineSegment[] = []

  // Regex to scan: nodeToken (connector [|label|] nodeToken)*
  // Node token: word chars optionally followed by bracketed label
  // We need to handle: A, A[lbl], A(lbl), A{lbl}, A([lbl]), A((lbl)), A(((lbl))), A[[lbl]], A[(lbl)], A{{lbl}}
  const NODE_TOKEN_RE = /[\w]+(?:\(\(\(.*?\)\)\)|\(\(.*?\)\)|\(\[.*?\]\)|\[\[.*?\]\]|\[\(.*?\)\)|\{\{.*?\}\}|\{.*?\}|\[\/.*?\/\]|\[\\.*?\\\]|\[\/.*?\\\]|\[\\.*?\/\]|\[.*?\]|\(.*?\)|>.*?\])?/

  // Full pattern: grab the first node, then (connector |label|? node)*
  const FULL_RE = new RegExp(
    `^(${NODE_TOKEN_RE.source})` +
    `(?:\\s*(-{1,3}(?:\\.{1,2})?-{0,2}>?|={2,3}>?|--?[xo])(?:\\|([^|]*)\\|)?\\s*(${NODE_TOKEN_RE.source}))+$`
  )

  if (!FULL_RE.test(line)) {
    // Try simpler: just check if there's a connector anywhere
    // Manual parse
    return manualTokenize(line)
  }

  return manualTokenize(line)
}

function manualTokenize(line: string): LineSegment[] | null {
  // Manual left-to-right scanner
  // We consume: nodeToken → connector → optionalLabel → nodeToken → ...
  let pos = 0
  const str = line.trim()
  const segments: LineSegment[] = []

  function skipWS() { while (pos < str.length && str[pos] === ' ') pos++ }

  function readNodeToken(): string | null {
    skipWS()
    const start = pos
    // First must be word char
    if (pos >= str.length || !/\w/.test(str[pos])) return null
    while (pos < str.length && /\w/.test(str[pos])) pos++

    // Now optionally read bracket content — balanced
    if (pos < str.length) {
      const open = str[pos]
      let close = ''
      let depth = 0

      if (open === '[') { close = ']'; depth = 1; pos++ }
      else if (open === '(') { close = ')'; depth = 1; pos++ }
      else if (open === '{') { close = '}'; depth = 1; pos++ }
      else if (open === '>') { close = ']'; depth = 1; pos++ }

      if (depth > 0) {
        while (pos < str.length && depth > 0) {
          if (str[pos] === open && open !== '>') depth++
          else if (str[pos] === close) depth--
          if (depth > 0) pos++
          else pos++ // consume closing bracket
        }
        // Check for doubled brackets: (( )) etc — already consumed first set
        // Peek: if next char is same open again and we just read single
      }
    }

    return str.slice(start, pos)
  }

  function readConnector(): { conn: string; inlineLabel: string } | null {
    skipWS()
    const start = pos
    // Connectors: --- --> -.- -.-> ==> === --x --o -- -
    // Must start with - or =
    if (pos >= str.length || (str[pos] !== '-' && str[pos] !== '=')) return null
    while (pos < str.length && (str[pos] === '-' || str[pos] === '=' || str[pos] === '.' || str[pos] === '>' || str[pos] === 'x' || str[pos] === 'o')) {
      pos++
    }
    const conn = str.slice(start, pos)
    if (conn.length === 0) return null

    // Handle "-- label text -->" inline label syntax (label between opening dashes and closing arrow)
    // e.g. "A -- Yes --> B" or "A -- some text --> B"
    // If connector so far is "--" or similar (no ">") and next non-space chars are text followed by "-->"-style connector,
    // consume that text as the inline label.
    let inlineLabel = ''
    if (!conn.includes('>') && !conn.includes('x') && !conn.includes('o')) {
      skipWS()
      // Peek ahead: if next char is a word char (not | or -), this could be an inline label
      if (pos < str.length && /\w/.test(str[pos])) {
        // Look ahead for a closing connector (-- or --> etc.) preceded by text
        const rest = str.slice(pos)
        const inlineLabelMatch = rest.match(/^([\w][^|>]*?)\s*(-{1,3}(?:\.{1,2})?-{0,2}>?|={2,3}>?|--?[xo])/)
        if (inlineLabelMatch) {
          inlineLabel = inlineLabelMatch[1].trim()
          pos += inlineLabelMatch[1].length
          // Skip whitespace before the closing connector
          skipWS()
          // Read the closing connector
          const closeStart = pos
          while (pos < str.length && (str[pos] === '-' || str[pos] === '=' || str[pos] === '.' || str[pos] === '>' || str[pos] === 'x' || str[pos] === 'o')) {
            pos++
          }
          // The full connector is opening + closing (e.g. "--" + "-->")
          // We return the closing part as the canonical connector for type detection
          const closingConn = str.slice(closeStart, pos)
          return { conn: closingConn || conn, inlineLabel }
        }
      }
    }

    return { conn, inlineLabel }
  }

  function readEdgeLabel(): string {
    skipWS()
    if (pos >= str.length || str[pos] !== '|') return ''
    pos++ // consume opening |
    const start = pos
    while (pos < str.length && str[pos] !== '|') pos++
    const label = str.slice(start, pos)
    if (pos < str.length) pos++ // consume closing |
    return label.replace(/^["']|["']$/g, '').trim()
  }

  // Read first node
  const firstNode = readNodeToken()
  if (!firstNode) return null
  segments.push({ node: firstNode })

  // Read (connector [label] node)* chains
  while (pos < str.length) {
    skipWS()
    if (pos >= str.length) break

    const connResult = readConnector()
    if (!connResult) break

    // Pipe-style label takes priority; inline label (-- text -->) used as fallback
    const pipeLabel = readEdgeLabel()
    const edgeLabel = pipeLabel || connResult.inlineLabel
    skipWS()

    const nextNode = readNodeToken()
    if (!nextNode) break

    segments.push({ node: nextNode, connector: connResult.conn, edgeLabel })
  }

  return segments.length >= 2 ? segments : null
}
