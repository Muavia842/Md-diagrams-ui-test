# MermaidWeb — Architecture Decision Document

> **Type:** Architecture specification
> **Date:** 2026-04-30
> **Scope:** Core system design — what we build, why, and how every part connects.

---

## Table of Contents

1. [What the Product Is](#1-what-the-product-is)
2. [The Two Non-Negotiable Goals](#2-the-two-non-negotiable-goals)
3. [Why the Current Architecture Fails](#3-why-the-current-architecture-fails)
4. [What Is Pattern 8](#4-what-is-pattern-8)
5. [Pattern 8 — What Gets Used and Why](#5-pattern-8--what-gets-used-and-why)
6. [Pattern 8 — How It Works Step by Step](#6-pattern-8--how-it-works-step-by-step)
7. [The Document Model](#7-the-document-model)
8. [The Action Vocabulary](#8-the-action-vocabulary)
9. [The Rendering Engine](#9-the-rendering-engine)
10. [Technology Choices](#10-technology-choices)

---

## 1. What the Product Is

MermaidWeb is a web-based diagramming editor. The user writes Mermaid source code on the left; a rendered diagram appears on the right — visually identical to official Mermaid output. Every element on the diagram is also directly editable on the canvas: drag nodes, change colours, draw connections, edit labels, delete elements. Every canvas interaction immediately updates the source code.

The product is a paid SaaS with Free, Pro, and Team tiers, targeting software engineers, technical writers, product managers, and consultants.

---

## 2. The Two Non-Negotiable Goals

### Goal 1 — 100% Mermaid SVG Visual Parity

Every rendered diagram must be visually identical to what the official Mermaid library produces for the same source code:

- Edges must follow the same smooth curves, produced by the same cubic B-spline interpolation through Dagre waypoints.
- Node dimensions, padding, border radii, and typography must match exactly.
- Subgraph containers must match Mermaid's visual representation.
- Theme variables must map to the same visual output.

Any visual difference undermines user trust — users compare against mermaid.live and will notice.

### Goal 2 — Every Element Is Editable on the Canvas

Users must be able to interact with every rendered element without touching source code:

- Clicking a node selects it and shows a floating action toolbar.
- Dragging a node repositions it; the diagram updates.
- Picking a colour recolours the node; the source code updates.
- Drawing from a connection anchor creates a new edge in the source.
- Right-clicking opens a context menu.
- Deleting an element removes it from both canvas and source.
- Multi-select enables bulk operations.

---

## 3. Why the Current Architecture Fails

The current system converts Mermaid source into Cytoscape's element format and uses Cytoscape as both the layout engine and the renderer. The problem:

**How Mermaid makes edges:**
1. Parses source → graph structure
2. Runs Dagre layout → returns per-node `{x, y, width, height}` and per-edge waypoints (routed around obstacles)
3. Applies `d3.line().curve(d3.curveBasis)(waypoints)` → smooth SVG path
4. Renders SVG

**How Cytoscape makes edges:**
1. Runs Dagre internally
2. Writes node positions into Cytoscape
3. **Discards the edge waypoints**
4. Draws edges using its own curve algorithm — no obstacle awareness

Because Cytoscape discards the waypoint data before drawing, no Cytoscape configuration can reproduce Mermaid's output. Four serious engineering attempts confirmed this. The conclusion: 100% parity requires leaving Cytoscape's rendering pipeline entirely.

---

## 4. What Is Pattern 8

Pattern 8 is the combination of **two proven ideas** applied together to solve the specific problem of a Mermaid-compatible diagram editor.

**Simple definition:** Pattern 8 = Custom SVG Renderer + Document Model + Mermaid for Import/Export only.

Three things work together:

1. **Custom SVG Renderer** — Use Mermaid's internal algorithms (Dagre + d3.curveBasis) directly. Never call the Mermaid library for rendering. The output is mathematically identical — not an approximation, the same calculation.

2. **Document Model as Single Source of Truth** — Maintain one structured, typed, in-memory representation of the diagram. This is the authoritative data. The Mermaid source text and the canvas SVG are both derived from the Document Model — both are views only, neither is authoritative.

3. **Mermaid for Import/Export only** — The Mermaid library has exactly two roles: (a) parse user-written Mermaid syntax into a Document Model, (b) serialize the Document Model back into Mermaid syntax. The Mermaid library plays no role in rendering.

**Why only Pattern 8?** Of the alternatives:
- Pattern 1 (DOM Overlay) — achieves visual parity but every edit is a source text mutation, which is fragile
- Pattern 2 (Custom Renderer only) — achieves parity but the editing model is not sustainable
- Pattern 6 (Document Model only) — has the correct editing model but is missing an explicit Mermaid parity contract
- **Pattern 8 = Pattern 2 + Pattern 6 combined** — both goals achieved simultaneously

---

## 5. Pattern 8 — What Gets Used and Why

Every library in Pattern 8 has one specific job. All are free and open source.

### 5.1 Core Libraries — The Parity Stack

| Library | Role | Why |
|---|---|---|
| **dagre** | Graph layout engine | The exact library Mermaid uses internally. Same library → same node positions → same edge waypoints |
| **d3-shape** (`curveBasis`) | Edge curve generation | The exact function Mermaid uses for edge paths. Same function → same SVG path data |
| **d3-path** | SVG path construction | Companion to d3-shape |
| **elkjs** | Alternative layout engine | Powers the "Adaptive" layout option; lazy-loaded so it does not affect initial bundle size |
| **mermaid** (library) | Parser only | Used only to parse Mermaid syntax into an AST — never used for rendering |

### 5.2 State Management

| Library | Role | Why |
|---|---|---|
| **zustand** | Client-side state store | Lightweight, no Provider boilerplate, slice-based organization, built-in devtools |
| **immer** | Immutable Document Model updates | Write mutations in a natural style; Immer produces immutable snapshots via structural sharing. Required for correct undo/redo |

### 5.3 Framework & Language

| Library | Role | Why |
|---|---|---|
| **Next.js 15** (App Router) | Web framework | Server components reduce JS payload; edge rendering for share pages; zero-config Vercel deployment |
| **TypeScript** (strict mode) | Language | Document Model, Actions, and Renderer contract are all expressed as types. Compile-time safety catches bugs before runtime |
| **React** | UI | Concurrent features, Suspense for code-splitting, declarative SVG tree |

### 5.4 UI & Interaction

| Library | Role | Why |
|---|---|---|
| **Radix UI** | Accessible UI primitives | Correct ARIA, keyboard navigation, and focus management built in; unstyled so it does not constrain visual design |
| **Tailwind CSS + CSS custom properties** | Styling | Utility classes for layout; CSS variables for the runtime-switchable 20-theme system |
| **@use-gesture/react** | Drag/pan/pinch handling | Single API for mouse and touch. Drag and pinch-zoom work consistently on desktop and mobile |
| **@floating-ui/react** | Toolbar and menu positioning | Viewport-aware — floating toolbars never clip off-screen |
| **Framer Motion** | Animations | Modal and panel open/close transitions |
| **lucide-react** | Icons | Single icon family, consistent stroke width |
| **react-colorful** | Color picker | Small, zero-dependency color picker component |

### 5.5 Code Editor

| Library | Role | Why |
|---|---|---|
| **CodeMirror 6** | Code editor | Mature Mermaid syntax highlighting mode; fully extensible for custom completions and inline error annotations |

### 5.6 Collaboration & Real-Time

| Library | Role | Why |
|---|---|---|
| **Yjs** | CRDT engine | Industry standard used by Notion and tldraw. Operates on the Document Model directly |
| **y-websocket** | WebSocket provider for Yjs | Self-hosted real-time sync between collaborators |

### 5.7 Backend & Database

| Library | Role |
|---|---|
| **mongoose** | MongoDB ORM |
| **next-auth (Auth.js v5)** | Authentication |
| **bcryptjs** | Password hashing |
| **jsonwebtoken** | JWT session management |
| **nodemailer** | Transactional emails (verification, password reset, team invites) |
| **nanoid** | URL-safe unique ID generation |
| **pino** | Structured logging with request-ID correlation |
| **@upstash/redis** | Serverless Redis for caching and session blocklist |
| **@upstash/ratelimit** | Sliding-window rate limiter per route per tier |

### 5.8 Validation & Forms

| Library | Role |
|---|---|
| **zod** | Schema validation at every IO boundary. One declaration produces both a runtime validator and a TypeScript type |
| **react-hook-form** | Uncontrolled form state — no per-keystroke re-renders |

### 5.9 Export

| Library | Role |
|---|---|
| **jspdf** | PDF generation |
| **jszip** | Multi-diagram bulk export as zip |
| Native Canvas API | PNG/JPG — rasterize SVG to canvas, then `toDataURL()` |

### 5.10 AI (Phase 10)

| Library | Role |
|---|---|
| **@anthropic-ai/sdk** | Claude API for diagram generation, refinement, image-to-diagram, and voice parsing |
| Browser Web Speech API | Live voice recording — no library needed, built into browsers |

### 5.11 Monetization

| Library | Role |
|---|---|
| **stripe** | Server-side Stripe SDK |
| **@stripe/stripe-js** | Client-side checkout redirect |

### 5.12 Testing & Observability

| Library | Role |
|---|---|
| **vitest** | Unit and integration test runner |
| **@playwright/test** | End-to-end browser tests |
| **@sentry/nextjs** | Error tracking with source maps and session replay |
| **posthog-js** | Product analytics, feature flags, funnel tracking |

---

## 6. Pattern 8 — How It Works Step by Step

### 6.1 The 7-Layer Architecture

Pattern 8 organises the system into 7 layers. Each layer has one responsibility, and layers communicate only with adjacent layers in a strict order:

```
┌─────────────────────────────────────────────────────────┐
│  Layer 7 — PRESENTATION                                  │
│  Pure components. Props in, events out. No logic.        │
│  Radix UI + Tailwind + Framer Motion + lucide-react      │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 6 — HOOKS & CONTAINERS                            │
│  Subscribe to store slices; pass data down to components.│
│  Custom hooks: selection, drag, export, voice            │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 5 — INTERACTION ENGINE                            │
│  DOM events → Actions. Click, drag, keyboard, voice.     │
│  @use-gesture/react + react-hotkeys-hook                 │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 4 — RENDERER (Pure Function)                      │
│  Document Model → SVG Tree                               │
│  dagre + elkjs + d3-shape curveBasis                     │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 3 — STATE STORE (Single Source of Truth)          │
│  Document Model + selection + undo log + presence        │
│  zustand + immer                                         │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 2 — DOMAIN MODEL & SCHEMAS                        │
│  Types, zod validation, Importers, Exporters             │
│  zod + mermaid (parser only)                             │
└─────────────────────────────┬───────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────┐
│  Layer 1 — PERSISTENCE & SYNC                            │
│  MongoDB + localStorage cache + Yjs CRDT                 │
│  mongoose + yjs + y-websocket + Upstash Redis            │
└─────────────────────────────────────────────────────────┘
```

**Read path (top-down):** Layer 1 → Layer 2 → Layer 3 → Layer 4 → Layer 7
**Write path (bottom-up):** User event → Layer 6 Hook → Layer 5 Action → Layer 3 Reducer → Layer 4 re-render → Layer 7 update

**Rule: No layer may skip another.**

---

### 6.2 Step-by-Step: One Complete User Action

**Scenario:** The user changes a node's colour from grey to blue.

#### Step 1 — User Clicks the Canvas

Layer 5 (Interaction Engine) detects the click via a transparent interaction overlay that sits above the SVG. Events never land directly on the SVG.

```
User clicks
    ↓
Interaction Overlay (transparent layer)
    ↓
Node hit area matched
    ↓
Action dispatched: { type: "SELECT_NODE", nodeId: "A" }
```

#### Step 2 — State Store Updates

Layer 3 (State Store — zustand + immer) receives the Action. The reducer produces a new state in which node "A" is selected.

```
Action: SELECT_NODE
    ↓
zustand reducer (with immer)
    ↓
New state: { selectedNodeId: "A", document: unchanged }
```

#### Step 3 — Floating Toolbar Mounts

Layer 7 (Presentation) detects that a node is now selected. It reads the node's current colour from the Document Model and mounts the floating toolbar above the node's bounding box.

```
selectedNodeId = "A"
    ↓
Presentation layer
    ↓
ElementToolbar mounts above node "A"
    ↓
Colour picker shows current colour (grey)
```

#### Step 4 — User Picks Blue

The colour picker fires an event. Layer 5 (Interaction Engine) translates it into a typed Action.

```
Colour picker: blue selected
    ↓
Action dispatched: { 
  type: "SET_NODE_STYLE", 
  nodeId: "A", 
  style: { background: "#2563eb" } 
}
```

#### Step 5 — Document Model Updates

Layer 3 reducer receives the Action. Via Immer, a new Document Model is produced in which node "A" has a blue background. The previous Document Model is pushed onto the undo stack.

```
Reducer + Immer
    ↓
New Document Model:
  nodes: { "A": { ...previous, style: { background: "#2563eb" } } }
    ↓
Previous Document Model pushed onto undo stack
```

#### Step 6 — Only That Node Re-renders

Layer 4 (Renderer) receives the new Document Model. Each node component is independently memoised — React detects that only node "A"'s data changed. Only that node's SVG element re-renders.

```
New Document Model
    ↓
Renderer (pure function)
    ↓
React.memo detects: only node "A" changed
    ↓
Only node "A"'s <rect fill="#2563eb" /> updates
    ↓
All other nodes and edges untouched — under 16ms
```

#### Step 7 — Code Editor Updates

In parallel, the Serialiser (Layer 2 Exporter) converts the new Document Model into Mermaid source text and writes it to the CodeMirror editor.

```
New Document Model
    ↓
Mermaid Serialiser
    ↓
"style A fill:#2563eb,stroke:#1d4ed8"
    ↓
Written into CodeMirror editor
```

#### Step 8 — Auto-save Queues the Change

The Action is added to the auto-save queue. After a 5-second debounce, a PATCH request is sent to the server. The save indicator updates to "Saved".

```
Action queued
    ↓
5s debounce
    ↓
PATCH /api/diagrams/:id
    ↓
MongoDB updated
    ↓
Status bar: "Saved ✓"
```

#### Step 9 — Collaborators Receive the Update

Yjs CRDT broadcasts the Document Model change over WebSocket to all connected collaborators. Their renderers update node "A" to blue.

```
Yjs CRDT
    ↓
WebSocket broadcast
    ↓
Collaborator's browser: Document Model updated
    ↓
Their renderer: node "A" turns blue
```

#### Step 10 — Undo Works Perfectly

The user presses Ctrl+Z. The history slice pops the previous Document Model from the undo stack. The canvas, code editor, and all collaborators revert simultaneously.

```
Ctrl+Z
    ↓
Action: { type: "UNDO" }
    ↓
Previous Document Model popped from undo stack
    ↓
Renderer + Serialiser both update
    ↓
Collaborators also revert
```

**No special undo logic was written for this feature. The same mechanism works automatically for every Action.**

---

### 6.3 Step-by-Step: User Types Mermaid Code

Scenario: The user types a new diagram in the code editor.

```
User types in CodeMirror:
  "flowchart TB\n  A --> B --> C"
    ↓
Auto-update fires after debounce
    ↓
Mermaid Parser (mermaid library — parser role only)
    ↓
Parsed AST → Document Model Importer
    ↓
New Document Model: { nodes: {A, B, C}, edges: {A→B, B→C} }
    ↓
Action: { type: "LOAD_DOCUMENT", document: newDocument }
    ↓
State Store: previous Document Model replaced
    ↓
Renderer: Layout (dagre) → SVG tree
    ↓
Canvas renders: A → B → C with smooth curved edges
```

---

### 6.4 Step-by-Step: How the Renderer Works Internally

The renderer is a pure function: `renderDocument(document, theme) → SVG Tree`

```
INPUT: Document Model + Theme
    │
    ▼
STAGE 1 — LAYOUT (runs in a Web Worker)
    │
    ├── dagre receives nodes, edges, subgraphs
    ├── dagre computes:
    │     - Per node: {x, y, width, height}
    │     - Per edge: waypoints [{x1,y1}, {x2,y2}, ...]
    │       (waypoints are routed around obstacle nodes)
    └── Layout Result ready
    │
    ▼
STAGE 2 — SVG RENDERING (main thread)
    │
    ├── For each NODE:
    │     - Select the shape component (rectangle/diamond/stadium/etc.)
    │     - Read position and size from Layout Result
    │     - Produce SVG geometry: <rect>, <polygon>, <ellipse>, etc.
    │     - Apply style (fill, stroke, text colour)
    │
    ├── For each EDGE:
    │     - Take dagre's waypoints
    │     - Apply d3.line().curve(d3.curveBasis)(waypoints)
    │     - Result: smooth curved SVG <path d="M...C...C..."/>
    │     - This is the exact same calculation Mermaid performs
    │     - Render arrowhead (vee/triangle/circle/cross)
    │
    ├── For each SUBGRAPH:
    │     - Calculate bounding box of children
    │     - Render container rectangle with label
    │
    └── OUTPUT: React SVG element tree (declarative, diffable)
```

**Key point:** Applying `d3.curveBasis` to the same waypoints produces the same SVG path data that Mermaid generates. This is mathematical equivalence — not an approximation.

---

### 6.5 Canvas Layer Composition

The canvas is composed of four stacked layers:

```
┌─────────────────────────────────────────┐
│  Layer 4: FLOATING UI                    │
│  ElementToolbar, ContextMenu, Modals     │
│  Pointer events: all (topmost)           │
├─────────────────────────────────────────┤
│  Layer 3: INTERACTION OVERLAY            │
│  Transparent hit areas per node/edge     │
│  Selection rects, anchor buttons (+)     │
│  Drag ghost previews                     │
│  Pointer events: all user input          │
├─────────────────────────────────────────┤
│  Layer 2: DIAGRAM (SVG Renderer Output)  │
│  Pure SVG — nodes, edges, subgraphs      │
│  Pointer events: DISABLED                │
│  (clicks pass through to Layer 3)        │
├─────────────────────────────────────────┤
│  Layer 1: BACKGROUND                     │
│  Canvas colour + dot/grid/cross pattern  │
│  Pointer events: none                    │
└─────────────────────────────────────────┘
```

**The user never interacts directly with the raw SVG.** The interaction overlay is a separate layer — the SVG is purely visual.

---

### 6.6 The Exact Role of the Mermaid Library

In Pattern 8, the Mermaid library has exactly two roles:

```
IMPORT DIRECTION (Mermaid source → Document Model):
  User writes code in the editor
      ↓
  mermaid.parse(code) → AST
      ↓
  Custom Importer: AST → Document Model
  ↑
  This is the only place the Mermaid library is called

EXPORT DIRECTION (Document Model → Mermaid source):
  Document Model changes (via canvas edit)
      ↓
  Custom Serialiser: Document Model → Mermaid source string
      ↓
  Written into CodeMirror editor
  ↑
  This is the only place Mermaid syntax is written

IN RENDERING: the Mermaid library is NOT involved
  - dagre is called directly
  - d3.curveBasis is called directly
  - The Mermaid library never renders anything
```

**Why this matters:** When Mermaid v12 ships and changes internal class names or internal APIs, the MermaidWeb renderer is completely unaffected — because it never calls the Mermaid library for rendering. Only the parser may need updating if new syntax constructs are introduced.

---

## 7. The Document Model

The Document Model is a structured, typed, in-memory representation of one diagram.

### What It Contains

| Field | Description |
|---|---|
| **Nodes** | Identifier, label, shape, visual style (bg colour, border colour, text colour, border width) |
| **Edges** | Identifier, source, target, optional label, visual style (colour, thickness, dash pattern, arrow type) |
| **Subgraphs** | Label, border style, fill colour, child node references |
| **Metadata** | Diagram type, direction, layout preference, theme name, title |
| **Raw source** | Original Mermaid source preserved so unmodelled syntax survives round-trips |

### What It Does Not Contain

Layout coordinates. Node positions and edge waypoints are computed by Dagre and held in a separate Layout Result object. The Document Model can be serialised, saved, and synced without caring about the current layout — layout is derived on demand.

### How It Is Created and Consumed

- **Created by:** Parser (from Mermaid source) or reducer (from an Action).
- **Consumed by:** Renderer (→ SVG), Serialiser (→ Mermaid source), Collaboration layer (→ other users), AI layer (→ reads context, writes via Actions).

---

## 8. The Action Vocabulary

Every change to the diagram — from user, AI, or collaborator — is expressed as a named, typed Action. This is the single unified interface for change.

### Why Actions Matter

| Concern | How Actions solve it |
|---|---|
| Undo / Redo | Actions are recorded in history; undoing inverts the last action or group |
| Audit logging | Every action has a timestamp, user ID, and type |
| Collaboration | Actions merge through Yjs CRDT; no special collaboration code path |
| AI integration | AI produces a list of Actions, dispatched like any user action |
| Testing | Tests dispatch Actions directly; verify resulting Document Model state |

### Core Action Types

- `ADD_NODE` — create a node with specified properties
- `DELETE_NODE` — remove node and cascade-delete connected edges
- `SET_NODE_LABEL` — edit a node's label
- `SET_NODE_SHAPE` — change node shape
- `SET_NODE_STYLE` — set background, border, or text colour
- `FIX_NODE_POSITION` — pin a node to a manual position
- `ADD_EDGE` — connect two nodes
- `DELETE_EDGE` — remove a connection
- `SET_EDGE_STYLE` — change edge colour, thickness, or dash pattern
- `LOAD_DOCUMENT` — replace the entire Document Model (triggered by code editor)
- `BATCH` — wrap multiple actions as one undo unit (used by AI and templates)

### How Actions Flow

```
User interaction
  → Interaction Overlay
    → Action dispatched to State Store
      → Reducer (Immer) → new Document Model
        ├─ Renderer → SVG update (only changed elements)
        ├─ Serialiser → CodeMirror update
        ├─ Auto-save queue → server patch
        └─ Yjs CRDT → collaborator broadcast
```

---

## 9. The Rendering Engine

### Core Pipeline

**Stage 1 — Layout (Web Worker)**
Dagre receives nodes, edges, and subgraphs from the Document Model. Returns per-node `{x, y, width, height}` and per-edge waypoint arrays. Because this is the same library with the same inputs, positions are identical to Mermaid's.

**Stage 2 — SVG Rendering (main thread)**
For each node: correct SVG geometry for the node's shape (rectangle, diamond, stadium, cylinder, hexagon, parallelogram, etc. — all 25+ shapes from Mermaid v11).
For each edge: `d3.curveBasis` applied to Dagre waypoints → smooth curved path. This is the same function Mermaid uses. Output is mathematically identical.

### Canvas Layer Composition

| Layer | Content | Pointer events |
|---|---|---|
| Background | Canvas colour, optional dot/grid/cross pattern | None |
| Diagram | SVG renderer output | Disabled — clicks pass through |
| Interaction overlay | Hit areas, selection rects, drag previews, anchor buttons | All user input |
| Floating UI | Element toolbar, context menu, tooltips, modals | Above everything |

### Performance

- Layout in Web Worker → UI never blocks during layout.
- Per-element memoisation → single node colour change re-renders only that node.
- Drag preview → ghost overlay moves, SVG does not re-render until mouse release.
- Target: canvas update after toolbar action under 16ms; layout for 100-node diagram under 300ms.

---

## 10. Technology Choices

| Concern | Choice | Reason |
|---|---|---|
| Framework | Next.js 15 (App Router) | Server components reduce JS payload; edge rendering for share pages |
| Language | TypeScript strict mode | Document Model, Actions, and Renderer contract expressed as types; compile-time safety |
| State management | Zustand + Immer | Minimal boilerplate; Immer enforces immutability without verbose spreads |
| UI primitives | Radix UI | Correct ARIA, keyboard nav, and focus management; unstyled so it does not constrain visual design |
| Styling | Tailwind CSS + CSS custom properties | Utility classes for layout; CSS variables for the runtime-switchable theme system |
| Code editor | CodeMirror 6 | Mature Mermaid syntax mode; extensible for custom completions and error annotations |
| Layout engine | Dagre (direct dependency) | Same library Mermaid uses; same inputs → same positions and waypoints |
| Edge curves | d3-shape `curveBasis` | Same function Mermaid uses for edge path generation |
| Gesture handling | @use-gesture/react | Unified mouse, touch, and pointer events; drag and pinch-zoom on desktop and mobile |
| Floating UI | @floating-ui/react | Viewport-aware positioning for toolbar and context menu |
| Collaboration | Yjs + y-websocket | Industry-standard CRDT; well-tested merge semantics |
| Schema validation | Zod | Single declaration → runtime validators + TypeScript types; used at every API boundary |
