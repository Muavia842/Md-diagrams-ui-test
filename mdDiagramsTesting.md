# MD Diagrams Testing Project — Implementation Plan

> **Type:** Implementation plan (testing project — diagrams only)
> **Date:** 2026-05-02
> **Scope:** A standalone testing app that meets 100% of the Mermaid-diagram requirements from `mdLayoutDecision.md` and `diagrampreviewfeatures.md`. No auth, no database, no collaboration, no AI, no monetization, no save/history, no multi-tab — only the **code editor + diagram preview canvas with full per-element editing**.
> **Goal:** Prove Pattern 8 works end-to-end for Mermaid diagrams in a small, focused project.

---

## Table of Contents

1. [What We Are Building (and What We Are NOT)](#1-what-we-are-building-and-what-we-are-not)
2. [The Two Hard Requirements](#2-the-two-hard-requirements)
3. [Tech Stack — Minimal Pattern 8](#3-tech-stack--minimal-pattern-8)
4. [Project Structure](#4-project-structure)
5. [The 7-Layer Architecture (Slimmed Down)](#5-the-7-layer-architecture-slimmed-down)
6. [Document Model — Types](#6-document-model--types)
7. [Action Vocabulary](#7-action-vocabulary)
8. [Layer-by-Layer Implementation Plan](#8-layer-by-layer-implementation-plan)
9. [Feature Coverage Matrix (Requirement → File)](#9-feature-coverage-matrix-requirement--file)
10. [Implementation Phases (Build Order)](#10-implementation-phases-build-order)
11. [Acceptance Criteria — When Is It "Done"](#11-acceptance-criteria--when-is-it-done)
12. [Out-of-Scope (Explicitly Not Building)](#12-out-of-scope-explicitly-not-building)

---

## 1. What We Are Building (and What We Are NOT)

### Building

A single-page web app at `/` that has:

- **Left pane** — CodeMirror 6 editor with Mermaid syntax highlighting. User types Mermaid source.
- **Right pane** — Diagram preview canvas. Renders the diagram with **100% Mermaid SVG visual parity**.
- **Every element on the canvas is editable** — node drag, color, shape, label, border; edge color, label, look, reverse, delete; subgraph color, label, border; add new nodes / edges / subgraphs from canvas.
- **Two-way sync** — edit in code → canvas updates; edit on canvas → code updates.
- **Undo / redo, multi-select, drag-to-connect, right-click context menus, floating element toolbar, zoom/pan, fit-to-screen, minimap, direction override, background patterns, expand/collapse subgraphs, presentation mode, PNG/SVG export.**

### NOT Building (out of scope for this testing project)

- No login / auth / user accounts
- No MongoDB / database / API routes
- No Yjs / real-time collaboration
- No AI / Claude integration
- No Stripe / monetization
- No save-to-cloud / history panel / multi-tab "All Code" view
- No 30-theme system (one light theme + one dark theme is enough)
- No PDF / JPG / Clipboard export (PNG and SVG only — they prove the pipeline)
- No Sentry / PostHog / analytics
- No share pages / SSR / edge rendering
- No team features

If a feature from `diagrampreviewfeatures.md` is in the **Out-of-Scope** section in §12, we do not build it. Everything else, we build.

---

## 2. The Two Hard Requirements

These are copy-pasted from `mdLayoutDecision.md` because they govern every decision below.

### Requirement 1 — 100% Mermaid SVG Visual Parity

The rendered diagram must be visually identical to mermaid.live for the same source. This means:

- We **do not** render via the Mermaid library.
- We **do not** use Cytoscape (it discards Dagre's edge waypoints — proven failure path).
- We call **Dagre directly** for layout → identical node positions and edge waypoints.
- We call **`d3.line().curve(d3.curveBasis)`** directly on Dagre's waypoints → identical SVG path data. This is mathematical equivalence, not approximation.
- All 25+ Mermaid node shapes, all edge arrow types, subgraphs, theme variables — all match.

### Requirement 2 — Every Element Is Editable on the Canvas

- Click node → selects, floating toolbar appears
- Drag node → repositions, source updates
- Pick color from toolbar → recolors, source updates
- Drag from anchor → creates new edge, source updates
- Right-click → context menu (different for canvas / node / edge / subgraph)
- Delete → removes from canvas + source
- `Ctrl+Click` → multi-select → bulk operations

Every canvas mutation flows through the same Action → Reducer → Document Model → Renderer + Serialiser pipeline.

---

## 3. Tech Stack — Minimal Pattern 8

Only the libraries that directly serve the diagram requirement. Everything backend / collab / AI / monetization is removed.

### 3.1 Core Parity Stack (non-negotiable)

| Library | Role |
|---|---|
| **dagre** | Layout — same library Mermaid uses |
| **d3-shape** (`curveBasis`) | Edge curve generation — same function Mermaid uses |
| **d3-path** | Companion to d3-shape |
| **mermaid** | Parser only — `mermaid.parse()` for AST. Never used to render. |

### 3.2 State

| Library | Role |
|---|---|
| **zustand** | Single store for Document Model + selection + history |
| **immer** | Immutable updates for the reducer |

### 3.3 Framework / Language

| Library | Role |
|---|---|
| **Next.js 15** (App Router) | One page (`/`). Pure client component for the editor. |
| **React 18** | UI |
| **TypeScript** (strict) | Types for Document Model, Actions, Renderer |

### 3.4 UI / Interaction

| Library | Role |
|---|---|
| **Tailwind CSS** | Layout + styling (one light + one dark theme) |
| **Radix UI** (`@radix-ui/react-dropdown-menu`, `@radix-ui/react-popover`, `@radix-ui/react-dialog`) | Dropdowns, popovers, modals — a11y baked in |
| **@use-gesture/react** | Drag, pan, pinch zoom — unified mouse + touch |
| **@floating-ui/react** | Floating toolbar + context menu positioning (viewport-aware) |
| **lucide-react** | Icons |
| **react-colorful** | Color picker |

### 3.5 Code Editor

| Library | Role |
|---|---|
| **CodeMirror 6** (`@codemirror/state`, `@codemirror/view`, `@codemirror/language`, `@codemirror/commands`, `@codemirror/search`) | Code editor with Mermaid syntax highlighting (custom StreamLanguage) |

### 3.6 Export

| Library | Role |
|---|---|
| Native `XMLSerializer` + `Blob` | SVG export |
| Native Canvas API (`drawImage` + `toDataURL`) | PNG export at 2× scale |

### 3.7 Dev / Test (optional but recommended)

| Library | Role |
|---|---|
| **vitest** | Unit tests for Importer / Serialiser / Reducer round-trips |
| **@playwright/test** | One smoke test: type code → diagram appears → click node → change color → code updates |

### 3.8 NOT Installed

`mongoose`, `next-auth`, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `nanoid`, `pino`, `@upstash/redis`, `@upstash/ratelimit`, `yjs`, `y-websocket`, `stripe`, `@stripe/stripe-js`, `@anthropic-ai/sdk`, `@sentry/nextjs`, `posthog-js`, `jspdf`, `jszip`, `framer-motion` (use CSS transitions), `elkjs` (dagre only), `react-hook-form`, `zod` (no API boundaries to validate).

---

## 4. Project Structure

```
md-diagrams-testing/
├── app/
│   ├── layout.tsx               # Root layout (Tailwind globals + dark mode)
│   ├── page.tsx                 # Single page — renders <Editor />
│   └── globals.css              # Tailwind base + CSS custom properties
│
├── components/
│   ├── Editor.tsx               # Top-level: split pane (CodeEditor | DiagramPanel)
│   ├── code/
│   │   ├── CodeEditor.tsx       # CodeMirror 6 wrapper
│   │   └── mermaidLanguage.ts   # Mermaid StreamLanguage for syntax highlight
│   ├── diagram/
│   │   ├── DiagramPanel.tsx     # Header + Canvas + Footer composition
│   │   ├── PreviewHeader.tsx    # Theme toggle (light/dark only)
│   │   ├── PreviewFooter.tsx    # Direction picker + Pattern selector + Expand/Collapse + Export
│   │   ├── DiagramCanvas.tsx    # SVG canvas (4 stacked layers — see §5.5)
│   │   ├── DiagramControls.tsx  # Undo/Redo/Zoom/Fit floating buttons
│   │   ├── Minimap.tsx          # Minimap overlay
│   │   ├── BackgroundLayer.tsx  # Dot/grid/cross pattern SVG
│   │   ├── InteractionOverlay.tsx  # Transparent hit-area layer (this is where ALL pointer events land)
│   │   ├── FloatingToolbar/
│   │   │   ├── ElementToolbar.tsx       # Floating toolbar (node / edge / subgraph variants)
│   │   │   ├── NodeToolbar.tsx
│   │   │   ├── EdgeToolbar.tsx
│   │   │   └── SubgraphToolbar.tsx
│   │   ├── ContextMenu/
│   │   │   ├── ContextMenu.tsx          # Generic portalled menu w/ submenus + drag handle
│   │   │   ├── CanvasContextMenu.tsx
│   │   │   ├── NodeContextMenu.tsx
│   │   │   ├── EdgeContextMenu.tsx
│   │   │   └── SubgraphContextMenu.tsx
│   │   ├── Pickers/
│   │   │   ├── ColorPicker.tsx          # react-colorful + recent-8 history
│   │   │   ├── ShapePicker.tsx          # Rectangle/Circle/Diamond/Stadium/Cylinder/Asymmetric
│   │   │   ├── BorderPicker.tsx         # Thin / Normal / Thick / dashed variants
│   │   │   ├── EdgeLookPicker.tsx       # 18 looks (smooth, curved, dashed, dotted, …)
│   │   │   ├── ArrowTypePicker.tsx      # 7 endpoint types
│   │   │   ├── DirectionPicker.tsx      # TD / LR / BT / RL
│   │   │   └── PatternSelector.tsx      # None / Dots / Grid / Cross / Graph + density + opacity
│   │   ├── ConnectDragOverlay.tsx       # Rubber-band line during drag-to-connect
│   │   ├── PresentationMode.tsx         # F11 fullscreen overlay
│   │   └── ExportButton.tsx             # PNG (2x) / SVG export
│   └── ui/                              # Tiny shared primitives (Button, Tooltip, Portal)
│
├── lib/
│   ├── document/
│   │   ├── types.ts                     # DocumentModel, Node, Edge, Subgraph, Style types
│   │   └── helpers.ts                   # createNode, createEdge, etc.
│   ├── importer/
│   │   ├── parseMermaid.ts              # mermaid.parse(...) → AST
│   │   └── astToDocument.ts             # AST → DocumentModel
│   ├── serializer/
│   │   └── documentToMermaid.ts         # DocumentModel → Mermaid source string
│   ├── layout/
│   │   ├── runDagre.ts                  # DocumentModel → LayoutResult (positions + waypoints)
│   │   └── layoutWorker.ts              # Web Worker entry
│   ├── renderer/
│   │   ├── renderDocument.tsx           # Pure: (DocumentModel, LayoutResult, Theme) → SVG <g>
│   │   ├── nodes/                       # All 25+ shape components
│   │   │   ├── RectangleNode.tsx
│   │   │   ├── DiamondNode.tsx
│   │   │   ├── StadiumNode.tsx
│   │   │   ├── CylinderNode.tsx
│   │   │   ├── HexagonNode.tsx
│   │   │   ├── ParallelogramNode.tsx
│   │   │   ├── CircleNode.tsx
│   │   │   ├── AsymmetricNode.tsx
│   │   │   └── … (full Mermaid v11 set)
│   │   ├── edges/
│   │   │   ├── EdgePath.tsx             # d3.curveBasis applied to waypoints
│   │   │   └── ArrowMarkers.tsx         # vee / triangle / circle / cross + double variants
│   │   └── subgraphs/
│   │       └── SubgraphContainer.tsx
│   ├── store/
│   │   ├── useDiagramStore.ts           # zustand + immer — Document Model + selection + history
│   │   ├── slices/
│   │   │   ├── documentSlice.ts
│   │   │   ├── selectionSlice.ts
│   │   │   ├── historySlice.ts          # undo/redo stack
│   │   │   ├── viewportSlice.ts         # zoom + pan
│   │   │   └── uiSlice.ts               # theme, pattern, direction override
│   │   └── actions.ts                   # Action types + reducer
│   ├── interaction/
│   │   ├── hitTest.ts                   # Pointer → element ID
│   │   ├── useNodeDrag.ts               # @use-gesture node drag → SET_NODE_POSITION
│   │   ├── usePanZoom.ts                # Canvas pan + scroll-zoom
│   │   ├── useConnectDrag.ts            # Drag-from-anchor → ADD_EDGE
│   │   ├── useMarquee.ts                # Marquee multi-select
│   │   └── useHotkeys.ts                # Ctrl+Z / Ctrl+Shift+Z / Delete / Ctrl+A / F11 / etc.
│   ├── export/
│   │   ├── exportSvg.ts
│   │   └── exportPng.ts                 # 2× scale via canvas
│   └── theme/
│       └── themes.ts                    # Light + dark token sets only
│
├── workers/
│   └── layout.worker.ts                 # Imports lib/layout/runDagre — runs in Web Worker
│
├── tests/
│   ├── unit/
│   │   ├── importer.test.ts             # Mermaid → Document round-trip
│   │   ├── serializer.test.ts           # Document → Mermaid round-trip
│   │   └── reducer.test.ts              # Each Action produces correct new state
│   └── e2e/
│       └── editor.spec.ts               # Playwright smoke
│
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
└── README.md
```

---

## 5. The 7-Layer Architecture (Slimmed Down)

Same structure as `mdLayoutDecision.md` §6.1, but Layer 1 (Persistence) and the collaboration parts of Layer 2 are removed.

```
Layer 7 — PRESENTATION         components/* (pure components, props in / events out)
Layer 6 — HOOKS & CONTAINERS   lib/interaction/use*.ts + zustand selectors
Layer 5 — INTERACTION ENGINE   InteractionOverlay + @use-gesture → Actions
Layer 4 — RENDERER             lib/renderer/renderDocument.tsx (pure function)
Layer 3 — STATE STORE          lib/store/useDiagramStore.ts (zustand + immer)
Layer 2 — DOMAIN MODEL         lib/document + lib/importer + lib/serializer
Layer 1 — (removed)            no persistence, no DB, no Yjs
```

**Read path:** `Layer 2 (parse) → Layer 3 (store) → Layer 4 (render) → Layer 7 (DOM)`
**Write path:** `User event → Layer 5 (Action) → Layer 3 (reducer) → Layer 4 (re-render) + Layer 2 (serialise back to code)`

**Hard rule:** layers communicate only with adjacent layers. The Presentation layer never imports the Renderer; it gets the SVG tree as a child.

### 5.1 Canvas Layer Composition (4 stacked DOM layers inside `DiagramCanvas`)

```
┌─────────────────────────────────────────┐
│ Floating UI         ElementToolbar, ContextMenu, Modals   pointer-events: auto
├─────────────────────────────────────────┤
│ Interaction Overlay Hit areas, anchors, drag previews     pointer-events: auto  ← ALL events
├─────────────────────────────────────────┤
│ Diagram (SVG)       Renderer output                       pointer-events: none  ← visual only
├─────────────────────────────────────────┤
│ Background          Pattern (dots/grid/cross)             pointer-events: none
└─────────────────────────────────────────┘
```

**The user never clicks the rendered SVG directly.** All clicks land on the transparent overlay.

---

## 6. Document Model — Types

```ts
// lib/document/types.ts

export type NodeShape =
  | 'rectangle' | 'rounded-rectangle' | 'stadium' | 'circle' | 'double-circle'
  | 'diamond' | 'hexagon' | 'parallelogram' | 'parallelogram-alt'
  | 'trapezoid' | 'trapezoid-alt' | 'cylinder' | 'subroutine'
  | 'asymmetric' | 'lean-right' | 'lean-left'
  // …all 25+ Mermaid v11 shapes

export interface NodeStyle {
  background?: string
  borderColor?: string
  textColor?: string
  borderWidth?: number       // 1 | 2 | 4
  borderDash?: number[]      // [] | [4,4] | [8,4] | etc.
}

export interface DiagramNode {
  id: string
  label: string
  shape: NodeShape
  style: NodeStyle
  fixedPosition?: { x: number; y: number }   // user-pinned
}

export type EdgeArrowType =
  | 'none' | 'cross' | 'double-cross' | 'point' | 'double-point'
  | 'circle' | 'double-circle'

export type EdgeLook =
  | 'classic' | 'smooth' | 'curved' | 'dashed' | 'dotted' | 'double'
  | 'thick' | 'bezier' | 'unbundled' | 'unbundled-multi' | 'straight'
  | 'haystack' | 'straight-triangle' | 'segments' | 'round-segments'
  | 'taxi' | 'round-taxi' | 'loop'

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

export interface DiagramSubgraph {
  id: string
  label: string
  childIds: string[]                // can include nested subgraph IDs
  style: { background?: string; borderColor?: string; borderDash?: number[] }
  collapsed?: boolean
}

export interface DocumentMetadata {
  diagramType: 'flowchart'          // testing project — flowchart only
  direction: 'TD' | 'LR' | 'BT' | 'RL'
  title?: string
}

export interface DocumentModel {
  nodes: Record<string, DiagramNode>
  edges: Record<string, DiagramEdge>
  subgraphs: Record<string, DiagramSubgraph>
  rootIds: string[]                 // top-level (not inside any subgraph)
  metadata: DocumentMetadata
  rawSource: string                 // preserved Mermaid source for unmodelled syntax
}

export interface LayoutResult {
  nodes: Record<string, { x: number; y: number; width: number; height: number }>
  edges: Record<string, { waypoints: { x: number; y: number }[] }>
  subgraphs: Record<string, { x: number; y: number; width: number; height: number }>
  bounds: { width: number; height: number }
}
```

---

## 7. Action Vocabulary

Every change is an Action. The reducer is the only function that mutates state.

### Document actions
- `LOAD_DOCUMENT` — replace whole document (fired by code-editor changes)
- `ADD_NODE` / `DELETE_NODE`
- `SET_NODE_LABEL` / `SET_NODE_SHAPE` / `SET_NODE_STYLE` / `SET_NODE_POSITION` / `FIX_NODE_POSITION`
- `ADD_EDGE` / `DELETE_EDGE` / `REVERSE_EDGE`
- `SET_EDGE_LABEL` / `SET_EDGE_STYLE` / `SET_EDGE_LOOK` / `SET_EDGE_ARROW_TYPE` / `SET_EDGE_ANIMATION`
- `ADD_SUBGRAPH` / `DELETE_SUBGRAPH`
- `SET_SUBGRAPH_LABEL` / `SET_SUBGRAPH_STYLE` / `WRAP_IN_SUBGRAPH` / `TOGGLE_SUBGRAPH_COLLAPSED`
- `DUPLICATE_NODE` / `DUPLICATE_EDGE` / `DUPLICATE_SUBGRAPH`
- `SET_DIRECTION`
- `BATCH` — wrap N actions as one undo unit

### Selection actions
- `SELECT` / `MULTI_SELECT_ADD` / `MULTI_SELECT_TOGGLE` / `CLEAR_SELECTION`

### Viewport actions
- `SET_ZOOM` / `SET_PAN` / `FIT_TO_SCREEN`

### History actions
- `UNDO` / `REDO`

Every dispatch is recorded in the history slice (except viewport + selection — those are not undoable).

---

## 8. Layer-by-Layer Implementation Plan

### 8.1 Layer 2 — Document Model + Importer + Serialiser

**`lib/document/types.ts`** — types from §6 above.

**`lib/importer/parseMermaid.ts`**
```ts
import mermaid from 'mermaid'
mermaid.initialize({ startOnLoad: false, securityLevel: 'loose' })

export async function parseMermaidSource(source: string) {
  // mermaid.parse returns the parser's diagram database
  const result = await mermaid.parse(source, { suppressErrors: false })
  // result.diagramType, result.config, etc.
  return result
}
```

**`lib/importer/astToDocument.ts`** — walks the Mermaid flowchart DB (`vertices`, `edges`, `subGraphs`) and produces a `DocumentModel`. Preserves `rawSource` so unmodelled syntax round-trips.

**`lib/serializer/documentToMermaid.ts`** — emits canonical Mermaid syntax:
```
flowchart TD
  A[Label] --> B((Circle))
  subgraph S1 [Group]
    C
  end
  style A fill:#2563eb,stroke:#1d4ed8,color:#fff
  linkStyle 0 stroke:#f59e0b,stroke-width:2px
```
Round-trip property (tested): `serialize(import(source)) ≡ source` for all features the model supports.

### 8.2 Layer 3 — State Store

**`lib/store/useDiagramStore.ts`** — one zustand store, slices composed:
```ts
const useDiagramStore = create<Store>()(
  immer((set, get) => ({
    ...documentSlice(set, get),
    ...selectionSlice(set, get),
    ...historySlice(set, get),
    ...viewportSlice(set, get),
    ...uiSlice(set, get),
    dispatch: (action) => reduce(set, get, action),
  }))
)
```

**Reducer** (`lib/store/actions.ts`) — exhaustive `switch` on `action.type`. Each case mutates the immer draft. Push the previous `document` onto `history.undoStack` before mutating (except `LOAD_DOCUMENT` which clears the stack).

### 8.3 Layer 4 — Renderer

**`lib/layout/runDagre.ts`**
```ts
import dagre from 'dagre'

export function runDagre(doc: DocumentModel, theme: Theme): LayoutResult {
  const g = new dagre.graphlib.Graph({ compound: true })
  g.setGraph({ rankdir: doc.metadata.direction, nodesep: 50, ranksep: 60 })
  g.setDefaultEdgeLabel(() => ({}))

  // Estimate node dimensions from label + shape (matches Mermaid's measurement)
  for (const node of Object.values(doc.nodes)) {
    g.setNode(node.id, { width: measureNode(node), height: measureNodeHeight(node), label: node.label })
  }
  for (const sg of Object.values(doc.subgraphs)) {
    g.setNode(sg.id, { label: sg.label })
    for (const childId of sg.childIds) g.setParent(childId, sg.id)
  }
  for (const edge of Object.values(doc.edges)) {
    g.setEdge(edge.source, edge.target, { id: edge.id })
  }

  dagre.layout(g)

  // Read out positions AND edge waypoints (this is what Cytoscape throws away)
  const nodes = {}, edges = {}, subgraphs = {}
  g.nodes().forEach(id => { /* collect x,y,width,height */ })
  g.edges().forEach(e => { edges[e.id] = { waypoints: g.edge(e).points } })
  return { nodes, edges, subgraphs, bounds: { /* … */ } }
}
```

**`workers/layout.worker.ts`** — wraps `runDagre` so layout never blocks main thread.

**`lib/renderer/renderDocument.tsx`** — pure function, returns React SVG tree:
```tsx
export function renderDocument(doc: DocumentModel, layout: LayoutResult, theme: Theme) {
  return (
    <svg width={layout.bounds.width} height={layout.bounds.height}>
      <defs><ArrowMarkers theme={theme} /></defs>
      {Object.values(doc.subgraphs).map(sg =>
        <SubgraphContainer key={sg.id} subgraph={sg} layout={layout.subgraphs[sg.id]} theme={theme} />)}
      {Object.values(doc.edges).map(edge =>
        <MemoEdgePath key={edge.id} edge={edge} waypoints={layout.edges[edge.id].waypoints} theme={theme} />)}
      {Object.values(doc.nodes).map(node =>
        <MemoNode key={node.id} node={node} layout={layout.nodes[node.id]} theme={theme} />)}
    </svg>
  )
}
```

**`lib/renderer/edges/EdgePath.tsx`** — the parity heart:
```tsx
import { line, curveBasis } from 'd3-shape'

const pathGenerator = line<{x:number;y:number}>().x(d => d.x).y(d => d.y).curve(curveBasis)

export function EdgePath({ edge, waypoints, theme }: Props) {
  const d = pathGenerator(waypoints)!
  return <path d={d} stroke={edge.style.color ?? theme.edgeStroke}
               strokeWidth={edge.style.thickness ?? 1.5}
               strokeDasharray={edge.style.dash?.join(',')}
               fill="none"
               markerEnd={`url(#arrow-${edge.style.arrowType})`} />
}
```

**Per-element memoisation** — `React.memo(NodeComponent, (a, b) => shallowEqual(a.node, b.node) && shallowEqual(a.layout, b.layout))`. One node colour change re-renders only that node's `<g>`.

### 8.4 Layer 5 — Interaction Engine

**`components/diagram/InteractionOverlay.tsx`** — single `<div>` covering the canvas with `pointer-events: auto`. Contains:
- Per-node transparent `<div>` hit-areas positioned from `LayoutResult`
- Per-edge invisible-but-thick `<svg><path>` for clickable edges
- Per-subgraph hit-areas
- Selection/marquee rectangle
- Drag-from-anchor `+` buttons on each node side
- Drag preview ghost layer

All gestures are wired with `@use-gesture/react`:
- `useDrag` on node hit-area → `SET_NODE_POSITION`
- `useDrag` on canvas background → pan
- `useWheel` → zoom (range 0.1× – 4×)
- `useDrag` on anchor `+` → starts `useConnectDrag`
- `useDrag` on empty area → marquee multi-select

### 8.5 Layer 6 — Hooks

- `useSelection()` — `(selectedIds, isSelected, focusElement, dimUnrelated)`
- `useNodeDrag(nodeId)` — wraps `@use-gesture` + dispatches actions
- `useConnectDrag(sourceId)` — manages drag-to-connect state and dispatches `ADD_EDGE` on drop
- `usePanZoom()` — centralises viewport math
- `useFitToScreen()` — exposed via `DiagramCanvasHandle` ref
- `useHotkeys()` — `Ctrl+Z`, `Ctrl+Shift+Z`, `Delete`, `Ctrl+A`, `Ctrl+Shift+B` (cycle pattern), `Ctrl+Shift+C` (copy code), `F11` (presentation), `Esc` (clear selection)

### 8.6 Layer 7 — Presentation

Pure components only. Examples:

- `ElementToolbar` — reads `selectedIds` from store, position computed by `@floating-ui/react`, contains `NodeToolbar | EdgeToolbar | SubgraphToolbar` based on selection type.
- `ContextMenu` — generic component with submenu support (120 ms hover-close), drag handle at top, arrow-key navigation, viewport clamping, portalled to `document.body` (z-index 9999).
- `Minimap` — small SVG that renders a downscaled `LayoutResult` and a viewport rectangle; click jumps the main viewport.

### 8.7 Two-Way Code ↔ Canvas Sync

```
┌──────────────────────────────────────────────────────────────┐
│ User types in CodeMirror                                     │
│   → debounce 300 ms                                          │
│   → parseMermaidSource(code)                                 │
│   → astToDocument(ast)                                       │
│   → dispatch({ type: 'LOAD_DOCUMENT', document })            │
│   → renderer + layout worker re-run                          │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ User edits on canvas                                         │
│   → action dispatched                                        │
│   → reducer mutates document                                 │
│   → in store subscribe: documentToMermaid(document)          │
│   → CodeMirror.dispatch({ changes: replace whole doc })      │
│      WITH a "programmatic update" annotation so the          │
│      debounced code-watcher does NOT re-parse and loop       │
└──────────────────────────────────────────────────────────────┘
```

The annotation breaks the loop. This is the single most important sync detail.

---

## 9. Feature Coverage Matrix (Requirement → File)

Maps every numbered feature in `diagrampreviewfeatures.md` §2 to the file that delivers it.

| # | Feature | File |
|---|---|---|
| 1 | Zoom (0.1× – 4×) | `lib/interaction/usePanZoom.ts` |
| 2 | Pan | `lib/interaction/usePanZoom.ts` |
| 3 | Node drag | `lib/interaction/useNodeDrag.ts` |
| 4 | Drag-to-connect | `lib/interaction/useConnectDrag.ts` + `ConnectDragOverlay.tsx` |
| 5 | Right-click context menu | `components/diagram/ContextMenu/*` |
| 6 | Element toolbar | `components/diagram/FloatingToolbar/ElementToolbar.tsx` |
| 7 | Multi-select (Ctrl+Click) | `lib/store/slices/selectionSlice.ts` + `InteractionOverlay.tsx` |
| 8 | Focus + dimming | CSS class toggling via `useSelection` (`opacity-30` on unrelated) |
| 9 | Edge highlight on node select | Selector in `useSelection` returns connected-edge IDs; renderer applies `stroke-width +1` |
| 10 | Expand / Collapse subgraphs | `TOGGLE_SUBGRAPH_COLLAPSED` action + custom collapse-aware Dagre wrapper |
| 11 | Go to Code | Importer attaches `sourceLine` to each element; `goToCode(id)` calls `EditorView.dispatch({ selection })` |
| 12 | Undo / Redo | `lib/store/slices/historySlice.ts` |
| 13 | Entrance animation | CSS `@keyframes` staggered via `animation-delay` (no Framer Motion) |
| 14 | Empty state | Conditional render in `DiagramCanvas.tsx` when `Object.keys(nodes).length === 0` |
| 15 | Fit to screen | `useFitToScreen` hook + `DiagramControls` button + auto-fit on `LOAD_DOCUMENT` |
| 16 | Resize / panel collapse re-fit | `ResizeObserver` on canvas container → `fitToScreen()` |
| 17 | Theme switching | `lib/theme/themes.ts` — light + dark only (full 30-theme system out of scope) |
| 18 | Background patterns | `BackgroundLayer.tsx` + `PatternSelector.tsx` (None/Dots/Grid/Cross/Graph + density + opacity) |
| 19 | Direction override | `DirectionPicker.tsx` → `SET_DIRECTION` action |
| 20 | Legend | `Legend.tsx` (portalled, shape-mode + subgraph-mode) |
| 21 | Minimap | `Minimap.tsx` |
| 22 | Presentation mode | `PresentationMode.tsx` (F11 / Ctrl+Shift+F → fullscreen overlay, controls auto-hide after 2 s) |
| 23 | Export pipeline | `lib/export/exportSvg.ts` + `exportPng.ts` (PNG 2× + SVG only — PDF/JPG/Clipboard out of scope) |
| 24 | Live tooltip on hover | Radix Tooltip on long-text nodes |
| 25 | Multi-diagram view | **Out of scope** (single-diagram testing project) |
| 26 | Auto-run rendering | 300 ms debounce in `CodeEditor.tsx` |
| 27 | Keyboard shortcuts | `lib/interaction/useHotkeys.ts` |

### Context-menu coverage (`diagrampreviewfeatures.md` §3)

| Menu | File | Items |
|---|---|---|
| Canvas | `CanvasContextMenu.tsx` | Add Node, Add Subgraph, Fit to Screen, Export, Copy as Mermaid |
| Node | `NodeContextMenu.tsx` + `NodeToolbar.tsx` | Shape, Color, Label, Border, Add Child, Add Parent, Wrap, Connect to…, Go to Code, Duplicate, Delete (two-click confirm) |
| Edge | `EdgeContextMenu.tsx` + `EdgeToolbar.tsx` | Look (18), Animate (3), Type (7), Color, Label, Reverse, Dashed/Solid, Go to Code, Duplicate, Delete |
| Subgraph | `SubgraphContextMenu.tsx` + `SubgraphToolbar.tsx` | Color, Label, Border, Edge, Add Node, Add Group, Go to Code, Duplicate, Delete |

### `DiagramCanvasHandle` imperative API

Exposed via `forwardRef + useImperativeHandle` from `DiagramCanvas.tsx`:
```ts
{ expandAll, collapseAll, fitToScreen, resize, exportDiagram, generatePreview }
```
(`copyToClipboard` deferred — out of scope for testing project; everything else is in.)

---

## 10. Implementation Phases (Build Order)

Build in this order. Each phase is independently demoable.

### Phase 0 — Project setup (½ day)
- `npx create-next-app@latest` with TS + Tailwind + App Router
- Install §3 dependencies (only the libraries actually used)
- Tailwind config + dark mode + CSS variables for theme tokens
- `lib/document/types.ts`
- Empty `app/page.tsx` rendering `<Editor />`

### Phase 1 — Read path: code → diagram (1.5 days)
- `parseMermaid.ts` + `astToDocument.ts` (flowchart only)
- `runDagre.ts` (main thread first, worker later)
- Renderer: `RectangleNode` + `EdgePath` only
- `CodeEditor.tsx` with hard-coded Mermaid sample → renders to canvas
- **Demo:** typing `flowchart TD\n A --> B` shows two boxes connected by a curved arrow.

### Phase 2 — Visual parity push (2 days)
- All 25+ node shapes
- All 7 arrow types + `<defs>` markers
- Subgraph containers with labels
- Background patterns (dots/grid/cross/graph)
- Light + dark themes
- **Acceptance:** side-by-side with mermaid.live for 10 representative diagrams — pixel diff under threshold.

### Phase 3 — Selection + floating toolbar (1 day)
- Interaction overlay with hit-areas
- Selection slice + click → select
- `ElementToolbar` with color/shape/label/border for nodes
- Edge toolbar (color/look/arrow/label/reverse)
- Subgraph toolbar
- **Demo:** click a node → toolbar appears → change colour → diagram updates.

### Phase 4 — Write path: canvas → code (1 day)
- `documentToMermaid.ts` serialiser
- Subscribe in store: on document change → write to CodeMirror with annotation to break loop
- Round-trip tests (vitest)
- **Demo:** every toolbar action updates the code editor in real time.

### Phase 5 — Drag, connect, multi-select, marquee (1.5 days)
- `useNodeDrag` (with `FIX_NODE_POSITION` on release)
- `usePanZoom`
- `useConnectDrag` + anchor `+` buttons + `ConnectDragOverlay`
- Multi-select (Ctrl+Click) + marquee
- Edge highlight on node select; focus + dimming

### Phase 6 — Context menus (1 day)
- Generic `ContextMenu` component (drag handle, submenus, viewport clamp, keyboard nav)
- Canvas / Node / Edge / Subgraph variants
- Two-click delete confirm

### Phase 7 — Undo/redo + hotkeys + go-to-code (½ day)
- History slice (push prev document on every documenting action)
- `useHotkeys` with all shortcuts
- Source-line tracking in importer → go-to-code

### Phase 8 — Polish features (1 day)
- Minimap
- `DirectionPicker` + override logic
- Expand/collapse subgraphs
- Fit-to-screen + auto-fit + ResizeObserver
- Entrance animation (staggered CSS)
- Live tooltip on hover (long labels)
- Empty state

### Phase 9 — Export + presentation (½ day)
- `exportSvg.ts` (XMLSerializer + Blob)
- `exportPng.ts` (rasterize to canvas at 2×, with 250 px padding + optional pattern composite)
- `PresentationMode.tsx`

### Phase 10 — Move layout to Web Worker + perf (½ day)
- Move `runDagre` into `workers/layout.worker.ts`
- Confirm: 100-node diagram lays out in under 300 ms; per-node colour change re-renders under 16 ms.

### Phase 11 — Tests (½ day)
- Vitest: importer + serialiser round-trips, reducer cases
- Playwright smoke: type → render → click → recolour → code updates

**Total estimate: ~10–11 working days.**

---

## 11. Acceptance Criteria — When Is It "Done"

The testing project is complete when **all** of these hold:

1. **Parity** — for 10 representative Mermaid sources, the rendered SVG path data for every edge matches mermaid.live's output, and node positions match within 1 px.
2. **Round-trip** — `serialize(import(source)) ≡ source` for all features the Document Model supports.
3. **Editing** — every feature in §9 row 1–24, 26–27 works (row 25 explicitly out of scope).
4. **Two-way sync** — code → canvas and canvas → code both work with no infinite loops.
5. **Undo/redo** — every documenting action can be undone with `Ctrl+Z` and redone with `Ctrl+Shift+Z`. Code editor and canvas revert together.
6. **Performance targets** — single-element re-render under 16 ms; 100-node layout under 300 ms; layout never blocks main thread.
7. **No Mermaid library calls during render** — verified by grepping the renderer code: only `dagre`, `d3-shape`, `d3-path` are imported. The `mermaid` package is imported only in `lib/importer/parseMermaid.ts`.
8. **No Cytoscape** — `cytoscape*` does not appear in `package.json`.

---

## 12. Out-of-Scope (Explicitly Not Building)

To keep this a small testing project — these are intentionally not built. If you want them later, they are additive on top of the same architecture.

| Excluded | Reason |
|---|---|
| Auth / accounts / next-auth | No user system needed for a parity test |
| MongoDB / mongoose / API routes | No persistence — diagram lives in memory + URL hash if needed |
| Yjs / collaboration / WebSocket | Single user testing |
| AI features / Claude integration | Out of diagram-rendering scope |
| Stripe / billing / tiers | Not a SaaS yet |
| Save / History panel / SaveDiagramModal | No persistence layer |
| Multi-tab / All-Code combined view | Single-diagram testing |
| 30-theme system (10 full + 20 BG-only + element palettes) | One light + one dark theme is enough to prove the theming pipeline |
| PDF / JPG / Clipboard export | PNG + SVG prove the rasterization + serialization pipelines |
| jspdf / jszip / framer-motion / elkjs / react-hook-form / zod / Sentry / PostHog | Not needed for diagram rendering |
| Sequence / class / state / ER / Gantt diagrams | Flowchart only — proves the architecture; other diagram types are additive |
| Mobile-first responsive layout | Desktop browser is the testing target |
| i18n | English only |

---

## Appendix A — package.json (planned)

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "zustand": "^4.5.0",
    "immer": "^10.1.0",
    "mermaid": "^11.0.0",
    "dagre": "^0.8.5",
    "d3-shape": "^3.2.0",
    "d3-path": "^3.1.0",
    "@use-gesture/react": "^10.3.0",
    "@floating-ui/react": "^0.27.0",
    "@radix-ui/react-dropdown-menu": "^2.1.0",
    "@radix-ui/react-popover": "^1.1.0",
    "@radix-ui/react-dialog": "^1.1.0",
    "@radix-ui/react-tooltip": "^1.1.0",
    "lucide-react": "^0.454.0",
    "react-colorful": "^5.6.1",
    "@codemirror/state": "^6.4.0",
    "@codemirror/view": "^6.34.0",
    "@codemirror/language": "^6.10.0",
    "@codemirror/commands": "^6.6.0",
    "@codemirror/search": "^6.5.0",
    "tailwindcss": "^3.4.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/dagre": "^0.7.52",
    "@types/d3-shape": "^3.1.6",
    "@types/d3-path": "^3.1.0",
    "vitest": "^2.1.0",
    "@playwright/test": "^1.48.0"
  }
}
```

## Appendix B — The Single Most Important File

`lib/renderer/edges/EdgePath.tsx` — this is where 100% Mermaid parity is achieved or lost.

```tsx
import { line, curveBasis } from 'd3-shape'

const pathGenerator = line<{ x: number; y: number }>()
  .x(d => d.x)
  .y(d => d.y)
  .curve(curveBasis)

export function EdgePath({ edge, waypoints, theme }: Props) {
  const d = pathGenerator(waypoints)
  if (!d) return null
  return (
    <path
      d={d}
      stroke={edge.style.color ?? theme.edgeStroke}
      strokeWidth={edge.style.thickness ?? 1.5}
      strokeDasharray={edge.style.dash?.join(',')}
      fill="none"
      markerEnd={`url(#arrow-${edge.style.arrowType})`}
    />
  )
}
```

**`waypoints` come straight from Dagre. `curveBasis` is the same function Mermaid uses. The output `d` attribute is therefore byte-identical to Mermaid's output for the same graph.** That is the entire trick of Pattern 8.
