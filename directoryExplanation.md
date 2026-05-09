# Directory Explanation

This document explains every folder and file inside `app/`, `components/`, and `lib/`.

---

## `app/`

The Next.js App Router entry point. Every file here is part of the framework's routing and layout system.

### `app/layout.tsx`
The **root layout** — the outermost HTML shell that wraps every page. It sets the page `<title>` to "MD Diagrams", attaches `globals.css`, and renders `<html>` / `<body>` tags that are shared across all routes. The `h-full overflow-hidden` classes on `<body>` make the app fill the viewport without scroll bars. Used by Next.js automatically — you never import it yourself.

### `app/page.tsx`
The **root page** for the `/` route. Its entire job is to import and render `<Editor />` from `components/Editor.tsx`. It is the bridge between Next.js routing and the application UI.

### `app/globals.css`
The **global stylesheet**. It does three things:
1. Imports Tailwind CSS via `@import "tailwindcss"`.
2. Defines CSS custom properties (design tokens) for both light mode (`:root`) and dark mode (`.dark`) — colors for the canvas, panels, nodes, edges, subgraphs, toolbars, and menus.
3. Adds global resets (`box-sizing`, `margin`/`padding` zero, `overflow: hidden`) and utility animations (`fadeInNode`, `fadeInEdge`) and the `.menu-item-hover` hover style used by context menus.
Used everywhere in the UI via `var(--token-name)` references.

### `app/favicon.ico`
Standard browser tab icon. Not referenced in code — Next.js picks it up automatically.

---

## `components/`

All React UI components. Split into `code/` (the text editor pane), `diagram/` (the visual canvas and all its sub-components), and the top-level `Editor.tsx` that composes them.

### `components/Editor.tsx`
The **root application component** rendered by `app/page.tsx`. It owns the two-pane split layout (code editor on the left, diagram preview on the right) and is the single place where the two sides are kept in sync.

Key responsibilities:
- Holds the current Mermaid source string in `useState`.
- On mount, parses the sample Mermaid code via `parseMermaidSource` and dispatches `LOAD_DOCUMENT` to the store.
- Subscribes to the document store. When the canvas changes the document (drag, context-menu action, toolbar edit), it serializes the new document back to Mermaid text via `documentToMermaid` and updates the code editor — preventing an infinite sync loop using `ignoreNextStoreUpdatesRef`.
- When the user types in the code editor, debounces 300 ms then parses the new source and dispatches `LOAD_DOCUMENT`.
- Renders the draggable divider between the two panes; dragging it adjusts `leftWidth` (percent) so either pane can be resized from 20 % to 75 %.

Used by: `app/page.tsx`.

---

### `components/code/`

#### `components/code/CodeEditor.tsx`
A **CodeMirror 6 wrapper** that renders the Mermaid text editor on the left pane. It initializes a full CodeMirror editor with line numbers, bracket matching, syntax highlighting, undo/redo history, fold gutter, and rectangular selection. A custom `PROGRAMMATIC_UPDATE` `StateEffect` marks updates that come from outside (e.g. when a canvas edit serializes back to code) so they are flagged as `isProgrammatic: true` in the `onChange` callback — `Editor.tsx` uses this flag to avoid re-parsing its own echoed updates. The editor is recreated from scratch when `isDark` changes so the theme extension is applied cleanly. Also exports the `MERMAID_SAMPLE` string (the default flowchart shown on first load).

Used by: `components/Editor.tsx`.

---

### `components/diagram/`

All visual canvas components. `DiagramCanvas.tsx` is the central piece; everything else supports it.

#### `components/diagram/DiagramPanel.tsx`
The **right-pane container** that wraps `DiagramCanvas` with a header bar and a footer toolbar. The header has the "Preview" label, a dark/light toggle button, and a presentation-mode (fullscreen) button. The footer has the `DirectionPicker`, `PatternSelector`, Expand All / Collapse All subgraph buttons, and SVG / PNG export buttons. On mount it detects the system dark-mode preference and sets the store accordingly. Export and expand/collapse actions are forwarded to `DiagramCanvas` via its imperative ref handle (`DiagramCanvasHandle`).

Used by: `components/Editor.tsx`.

#### `components/diagram/DiagramCanvas.tsx`
The **main interactive SVG canvas** — the largest and most complex component in the project. Responsibilities:

- **Layout**: calls `runDagre` whenever the document changes to compute node/edge/subgraph positions; stores the result as `layout` state.
- **Rendering**: calls `renderDocument` to build the SVG content, then wraps it in a `<div>` whose CSS `transform` applies the current pan/zoom from the viewport store.
- **Pan & zoom**: pointer events handle panning (drag on empty canvas) and the wheel event handles zoom toward the cursor.
- **Node/subgraph drag**: on `pointerdown` over a node or subgraph, stores a drag state ref; on `pointermove`, produces a `draggedPos` that overrides the layout in `displayLayout` so the element follows the cursor live. On `pointerup`, commits the position via `SET_NODE_POSITION`.
- **Edge drag-to-connect**: selecting a node shows anchor circles on its four sides; dragging one of them starts a dashed preview line; dropping on another node dispatches `ADD_EDGE`.
- **Hit testing**: uses `hitTest` on every pointer-down and right-click to find which element (node / edge / subgraph / canvas) was clicked.
- **Context menus**: right-click opens the appropriate typed context menu at the cursor position.
- **Keyboard shortcuts**: Delete/Backspace deletes the selected element; Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y trigger undo/redo; Escape clears selection.
- **Exposes an imperative handle** (`DiagramCanvasHandle`) with `fitToScreen`, `exportDiagram`, `expandAll`, and `collapseAll` — called by `DiagramPanel`.
- Renders child overlays: `BackgroundLayer`, `DiagramControls`, `Minimap`, `ElementToolbar`, and the four context menu variants.

Used by: `components/diagram/DiagramPanel.tsx`.

#### `components/diagram/BackgroundLayer.tsx`
A **memoized SVG layer** rendered behind the diagram. It tiles an SVG `<pattern>` across the canvas to produce one of five background patterns: `none`, `dots`, `grid`, `cross`, or `graph`. Spacing is controlled by a `density` prop (`fine` / `medium` / `coarse`). The pattern color adapts to dark/light mode via `isDark`. Pointer events are disabled so it never blocks canvas interaction.

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/DiagramControls.tsx`
A **floating control panel** rendered in the bottom-right corner of the canvas. Contains icon buttons for Undo, Redo, Zoom In, Zoom Out, and Fit to Screen, plus a small zoom percentage readout. Undo/Redo buttons are disabled (greyed out) when the respective stack is empty, using `useCanUndo` / `useCanRedo` from the store. All actions dispatch directly to the store.

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/Minimap.tsx`
A **memoized thumbnail** of the diagram rendered in the bottom-left corner. It scales all nodes down to fit a fixed 140 × 100 px box and draws a dashed viewport rectangle showing what is currently visible. Clicking anywhere on the minimap jumps the viewport to centre on that point by calling the `onJump` callback. Returns `null` if the diagram is empty.

Used by: `components/diagram/DiagramCanvas.tsx`.

---

### `components/diagram/ContextMenu/`

#### `components/diagram/ContextMenu/ContextMenu.tsx`
The **generic context menu primitive**. Renders into `document.body` via `createPortal` so it is always on top regardless of stacking contexts. Features: viewport-clamping on mount (prevents the menu from appearing off-screen), outside-click-to-close with a 100 ms delay (so the right-click that opened it does not immediately close it), Escape key to close, a draggable grip handle at the top so the user can reposition it, and nested submenu support with hover-delay open/close. Accepts an array of `MenuItem` objects with optional `icon`, `submenu`, `danger`, `disabled`, and `separator` flags.

Used by: all four typed context menu components below.

#### `components/diagram/ContextMenu/CanvasContextMenu.tsx`
Context menu for **right-clicking empty canvas space**. Items: Add New Node, Add Subgraph (creates a subgraph with one child node via a `BATCH` action), Fit to Screen, and Copy as Mermaid (serializes the document to Mermaid text and writes it to the clipboard).

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/ContextMenu/NodeContextMenu.tsx`
Context menu for **right-clicking a node**. Items: Add Child Node (creates a node and connects it below), Add Parent Node (creates a node and connects it above), Connect to… (triggers connect mode), Wrap in Subgraph, Go to Code, Duplicate, and Delete (with a confirm-on-second-click safety gate).

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/ContextMenu/EdgeContextMenu.tsx`
Context menu for **right-clicking an edge**. Items: Look submenu (9 styles: classic, smooth, curved, dashed, dotted, double, thick, bezier, straight), Arrow Type submenu (7 types), toggle Dashed/Solid, Reverse Direction, Go to Code, Duplicate, and Delete (with confirm gate).

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/ContextMenu/SubgraphContextMenu.tsx`
Context menu for **right-clicking a subgraph**. Items: Expand/Collapse toggle, Add Node Inside, Add Nested Group, Go to Code, Duplicate, and Delete (with confirm gate).

Used by: `components/diagram/DiagramCanvas.tsx`.

---

### `components/diagram/FloatingToolbar/`

#### `components/diagram/FloatingToolbar/ElementToolbar.tsx`
The **floating toolbar dispatcher**. It reads the current selection from the store, computes screen coordinates for the selected element (node, edge, or subgraph), and renders via `createPortal` into `document.body` a positioned `<div>` that contains whichever of `NodeToolbar`, `EdgeToolbar`, or `SubgraphToolbar` is appropriate. The toolbar floats above the selected element. Returns `null` if nothing is selected.

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `components/diagram/FloatingToolbar/NodeToolbar.tsx`
Toolbar shown when a **node is selected**. Contains: a fill-color swatch (opens `ColorPicker` in a Radix UI `Popover`), a border-color swatch (opens `ColorPicker`), a shape button (opens `ShapePicker`), a border-style button (opens `BorderPicker`), an inline label-edit input (appears in place of the toolbar on click), Go to Code, Duplicate, and Delete (with confirm timeout). Uses `@radix-ui/react-popover` for the popover containers.

Used by: `components/diagram/FloatingToolbar/ElementToolbar.tsx`.

#### `components/diagram/FloatingToolbar/EdgeToolbar.tsx`
Toolbar shown when an **edge is selected**. Contains: an edge-color swatch (opens `ColorPicker`), a look dropdown (picks from 6 styles inline), an inline label-edit input, Reverse, Go to Code, Duplicate, and Delete.

Used by: `components/diagram/FloatingToolbar/ElementToolbar.tsx`.

#### `components/diagram/FloatingToolbar/SubgraphToolbar.tsx`
Toolbar shown when a **subgraph is selected**. Contains: a fill-color swatch (opens `ColorPicker`), an inline label-edit input, Expand/Collapse toggle, Go to Code, Duplicate, and Delete.

Used by: `components/diagram/FloatingToolbar/ElementToolbar.tsx`.

---

### `components/diagram/Pickers/`

Small, self-contained input widgets used inside popovers in the toolbars and footer.

#### `components/diagram/Pickers/ColorPicker.tsx`
A **color picker** built around `react-colorful`'s `HexColorPicker`. Shows the free-form hue/saturation/brightness picker, a grid of 15 preset hex colors, and a row of up to 8 recently used colors (tracked in local state). Calls `onChange` with a hex string on every change.

Used by: `NodeToolbar`, `EdgeToolbar`, `SubgraphToolbar`.

#### `components/diagram/Pickers/ShapePicker.tsx`
A **3-column grid of shape buttons** for the 12 node shapes supported by the UI (rectangle, rounded-rectangle, stadium, circle, double-circle, diamond, hexagon, parallelogram, cylinder, subroutine, asymmetric, trapezoid). Each button shows a Unicode preview glyph and a label. The active shape is highlighted in accent blue.

Used by: `NodeToolbar`.

#### `components/diagram/Pickers/BorderPicker.tsx`
A **list of 6 border presets** (Thin, Normal, Thick, Thin Dashed, Dashed, Thick Dashed). Each row renders a short SVG line that visually previews the stroke width and dash pattern. Calls `onChange(width, dash?)` when a preset is selected.

Used by: `NodeToolbar`.

#### `components/diagram/Pickers/DirectionPicker.tsx`
A **row of 4 direction buttons** (TD ↓, LR →, BT ↑, RL ←). The active direction is highlighted. Calls `onChange(dir)` with one of `'TD' | 'LR' | 'BT' | 'RL'`.

Used by: `components/diagram/DiagramPanel.tsx` (in the footer).

#### `components/diagram/Pickers/PatternSelector.tsx`
A **row of 5 pattern buttons** (None, Dots, Grid, Cross, Graph) plus a range slider for opacity (10–100). Calls `onChange(pattern, opacity)`. Used to control the background canvas pattern.

Used by: `components/diagram/DiagramPanel.tsx` (in the footer).

---

## `lib/`

All business logic, state, and data-processing code — framework-agnostic TypeScript/TSX that the components depend on.

### `lib/document/`

Core data model definitions and factories.

#### `lib/document/types.ts`
The **single source of truth for all data types** in the application. Defines:
- `NodeShape` — union of 16 shape string literals.
- `NodeStyle`, `DiagramNode` — the model for a node (id, label, shape, style, optional fixed position).
- `EdgeArrowType`, `EdgeLook`, `EdgeStyle`, `DiagramEdge` — the model for a directed edge.
- `SubgraphStyle`, `DiagramSubgraph` — the model for a group container (id, label, childIds, style, collapsed flag).
- `DiagramDirection` — `'TD' | 'LR' | 'BT' | 'RL'`.
- `DocumentMetadata`, `DocumentModel` — the top-level document (maps of nodes/edges/subgraphs, rootIds array, metadata, rawSource).
- `LayoutNode`, `LayoutEdge`, `LayoutSubgraph`, `LayoutResult` — the output produced by the layout engine (pixel positions and sizes, edge waypoints, bounds, collapsed set).
- `EMPTY_DOCUMENT` — the zero-value `DocumentModel` used as the initial store state.

Used by: every other file in the project.

#### `lib/document/helpers.ts`
**Factory functions** for creating new document entities with sane defaults. `createNode`, `createEdge`, and `createSubgraph` each accept partial overrides and fill in an auto-generated unique ID (timestamp + counter), default shape, default style, etc. The `uid` helper uses `Date.now()` + a module-level counter to guarantee uniqueness within a session.

Used by: context menus (CanvasContextMenu, NodeContextMenu, SubgraphContextMenu), DiagramCanvas (for the connect-drag feature), and the store slice.

---

### `lib/store/`

State management using Zustand.

#### `lib/store/actions.ts`
A **discriminated union type `Action`** listing every possible state mutation. There are 34 action types grouped into: document mutations (LOAD_DOCUMENT, ADD_NODE, DELETE_NODE, SET_NODE_LABEL, SET_NODE_SHAPE, SET_NODE_STYLE, SET_NODE_POSITION, DUPLICATE_NODE, ADD_EDGE, DELETE_EDGE, SET_EDGE_LABEL, SET_EDGE_STYLE, REVERSE_EDGE, DUPLICATE_EDGE, ADD_SUBGRAPH, DELETE_SUBGRAPH, SET_SUBGRAPH_LABEL, SET_SUBGRAPH_STYLE, TOGGLE_SUBGRAPH_COLLAPSED, WRAP_IN_SUBGRAPH, DUPLICATE_SUBGRAPH, SET_DIRECTION), selection (SELECT, MULTI_SELECT_TOGGLE, CLEAR_SELECTION), viewport (SET_ZOOM, SET_PAN, FIT_TO_SCREEN), history (UNDO, REDO), and batching (BATCH).

Used by: every component that calls `dispatch`, and by `documentSlice.ts`.

#### `lib/store/useDiagramStore.ts`
The **Zustand store** — the central state container for the entire application. Created with `subscribeWithSelector` so that `Editor.tsx` can subscribe to just the `document` slice without re-rendering on every state change. The store holds four state slices:
- `document` + `undoStack` + `redoStack` (from `DocumentState`) — the diagram data.
- `selection` — which element is selected (`focusedId`, `selectedIds`, `selectedType`).
- `viewport` — `zoom`, `panX`, `panY`, `fitRequested` counter.
- `ui` — `theme`, `isDark`, `pattern`, `patternDensity`, `patternOpacity`, `directionOverride`, `presentationMode`.

The `dispatch` method handles selection and viewport actions inline (direct `set` calls) and routes all document mutations through `reduceDocument`. Also exports convenience hooks: `useDocument`, `useSelection`, `useViewport`, `useUI`, `useDispatch`, `useCanUndo`, `useCanRedo`.

Used by: almost every component.

#### `lib/store/slices/documentSlice.ts`
The **document reducer** — a pure function `reduceDocument(state, action) → state` implemented with Immer's `produce`. It handles every document-related action. Most mutations call `pushUndo` first, which snapshots the current document onto the undo stack (capped at 100 entries) and clears the redo stack. Notable behaviors: DELETE_NODE cascades to remove connected edges and remove the node from subgraph childIds lists; ADD_SUBGRAPH removes its children from rootIds; BATCH runs a list of actions sequentially by calling `reduceDocument` recursively with `reduce`.

Used by: `lib/store/useDiagramStore.ts`.

---

### `lib/importer/`

#### `lib/importer/parseMermaid.ts`
The **Mermaid-to-DocumentModel parser**. Takes a raw Mermaid flowchart string and produces a `DocumentModel`. It works line-by-line:
1. Detects the flow direction from the `flowchart TD` / `graph LR` header.
2. Tracks a `subgraphStack` to know which subgraph nodes should be added to as it encounters `subgraph` / `end` lines.
3. For each content line, tries `tryParseEdgeLine` first (handles chains like `A --> B --> C` including labeled edges `-->|Yes|`), then falls back to standalone node declaration parsing.
4. Accumulates `style` and `linkStyle` directives and applies them after the main pass.
5. Returns a complete `DocumentModel`.

The edge tokenizer `manualTokenize` is a hand-written left-to-right state machine that handles all Mermaid bracket notations (`[]`, `()`, `{}`, `[[]]`, `(())`, etc.) inside node tokens.

Used by: `components/Editor.tsx` (on mount and on every debounced code change).

---

### `lib/serializer/`

#### `lib/serializer/documentToMermaid.ts`
The **DocumentModel-to-Mermaid serializer** — the inverse of `parseMermaid`. Takes a `DocumentModel` and produces a valid Mermaid flowchart string. Order: `flowchart <direction>` header, then subgraphs (recursively for nesting), then root nodes not in any subgraph, then edges, then `style` directives for nodes with custom styles, then `linkStyle` directives for edges with custom styles. Helper functions handle shape bracket encoding (`nodeShapeOpen`/`nodeShapeClose`) and connector string selection (`edgeConnector`).

Used by: `components/Editor.tsx` (in the store subscriber that keeps the code pane in sync), `CanvasContextMenu` (Copy as Mermaid).

---

### `lib/layout/`

#### `lib/layout/runDagre.ts`
The **automatic graph layout engine**. An `async` function that dynamically imports `dagre` and uses it to compute x/y positions for every node, edge waypoint, and subgraph bounding box. Key behaviors:
- Collapsed subgraphs are represented as single fixed-size placeholder nodes in the dagre graph; their child nodes are hidden and their incoming/outgoing edges are rerouted to the placeholder.
- Expanded subgraphs use dagre's compound graph support (`setParent`) so children are laid out inside their container.
- After dagre runs, `clipPointToNodeBorder` trims each edge's start/end waypoints to the exact border of each node shape (special handling for diamond and circle; rectangular clip for all others).
- Returns a `LayoutResult` with pixel-precise positions, edge waypoints, bounds, and the set of collapsed subgraph IDs.

Also exports `clipPointToNodeBorder` directly — used by `DiagramCanvas` to recalculate edge endpoints live during node dragging.

Used by: `components/diagram/DiagramCanvas.tsx`.

---

### `lib/interaction/`

#### `lib/interaction/hitTest.ts`
The **pointer hit-testing utility**. Given a canvas-space (x, y) coordinate and the current `LayoutResult`, determines what element (if any) is under the cursor. Priority order: nodes first (bounding box with 4 px padding), then edges (within 8 px of any segment using point-to-segment distance), then subgraphs (bounding box), then canvas (fallback). Returns a typed `HitTarget` discriminated union.

Used by: `components/diagram/DiagramCanvas.tsx` (on every pointer-down and right-click).

---

### `lib/export/`

#### `lib/export/exportSvg.ts`
Two **export utilities** for saving the diagram:
- `exportSvg`: serializes the SVG element to XML, creates a Blob, and triggers a browser download as `diagram.svg`.
- `exportPng`: does the same but draws the SVG onto an off-screen `<canvas>` at 2× resolution (scale factor) with 250 px padding and a white background fill, then downloads as `diagram.png`.

Used by: `components/diagram/DiagramCanvas.tsx` (via the imperative `exportDiagram` handle called from `DiagramPanel`).

---

### `lib/theme/`

#### `lib/theme/themes.ts`
Defines the **`Theme` interface** and exports two theme objects: `lightTheme` and `darkTheme`. Each theme has named color values for node fill/stroke/text, edge stroke/text, subgraph fill/stroke/text, canvas background, and selection highlight color. The colors are chosen to match Mermaid's built-in "default" and "dark" themes.

Used by: `lib/store/useDiagramStore.ts` (initial state), `components/diagram/DiagramPanel.tsx` (theme toggle), `lib/renderer/renderDocument.tsx`, `NodeShapes.tsx`, `EdgePath.tsx`, `ArrowMarkers.tsx`, `SubgraphContainer.tsx`, `Minimap.tsx`.

---

### `lib/renderer/`

All SVG rendering logic — pure functions and components that turn `DocumentModel` + `LayoutResult` + `Theme` into SVG elements.

#### `lib/renderer/renderDocument.tsx`
The **top-level render function**. Called once per frame by `DiagramCanvas`. It:
1. Computes `hiddenNodeIds` — nodes inside collapsed subgraphs that must not be rendered.
2. Computes `visibleEdgeIds` — edges that are not internal to a collapsed subgraph and have a layout entry.
3. Computes `highlightedEdgeIds` — edges connected to the currently focused node (rendered with accent color).
4. Returns an `<svg>` element containing: `<ArrowMarkers>` defs, then `<SubgraphContainer>` for each subgraph, then `<EdgePath>` for each visible edge, then `<NodeShape>` for each visible node. Subgraphs render first so they appear behind edges and nodes.

Used by: `components/diagram/DiagramCanvas.tsx`.

#### `lib/renderer/nodes/NodeShapes.tsx`
A **memoized React component** that renders a single node as SVG. It switches on `node.shape` to draw the correct geometry for all 16 shape types (rectangle, rounded-rectangle, stadium, circle, double-circle, diamond, hexagon, parallelogram, parallelogram-alt, trapezoid, trapezoid-alt, cylinder, subroutine, asymmetric, lean-right, lean-left). Each shape combines an SVG primitive (rect, circle, polygon, path, ellipse) with a `<NodeText>` element. Border style (stroke color, width, dash array) and fill come from `node.style` with theme fallbacks. A `fadeInNode` animation is applied on first render. The `memo` equality function compares by reference for maximum performance.

Used by: `lib/renderer/renderDocument.tsx`.

#### `lib/renderer/edges/EdgePath.tsx`
A **memoized React component** that renders a single edge as SVG. Uses D3's `line` + `curveBasis` curve to draw a smooth curved path through the edge waypoints (with endpoints duplicated so the curve passes exactly through them). Renders three layered SVG elements: an invisible thick transparent path for a larger hit area, the visible curved body path, and a separate straight-line arrow tip (so the arrowhead always points precisely at the node border regardless of curve direction). Also renders an `EdgeLabel` if the edge has a label. Color, width, and dash pattern come from `edge.style` with theme fallbacks; a `fadeInEdge` animation plays on first render.

Used by: `lib/renderer/renderDocument.tsx`.

#### `lib/renderer/edges/ArrowMarkers.tsx`
Defines **SVG `<marker>` elements** inside a `<defs>` block for the 6 arrow types: `point` (filled triangle), `cross` (X), `double-cross` (two Xs), `circle` (open circle), `double-circle` (two concentric circles), `double-point` (two triangles). Each type is defined twice — once in the edge stroke color and once in the selection color — so selected edges automatically use the accent-colored arrowhead. Referenced by `EdgePath` via `url(#arrow-<type>)`.

Used by: `lib/renderer/renderDocument.tsx`.

#### `lib/renderer/subgraphs/SubgraphContainer.tsx`
A **memoized React component** that renders a single subgraph. When expanded: a rounded rectangle with the subgraph label in the top-left corner. When collapsed: a smaller pill-shaped rectangle with a ▶ triangle indicator and the label — visually indicating a collapsed group. Selection and dimming are applied via stroke color and opacity. Pointer events are disabled (interaction is handled at the canvas level via hit testing).

Used by: `lib/renderer/renderDocument.tsx`.
