# Diagram Preview Section — Features

> Source: extracted by analyzing project `.md` docs (`overview.md`, `projectDocumentation.md`, `diagramUiStructured.md`, `optionB.md`, `redesignemermaidweb.md`) and verified against `components/editor/DiagramCanvas.tsx`, `ElementToolbar.tsx`, and `ContextMenu.tsx`.

---

## 1. Diagram Preview Canvas — Section Layout

The Diagram Preview section (right side of `/editor`) is composed of:

```
┌─────────────────────────────────────────────────────────┐
│ PreviewHeader (Theme picker · Save · History)           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   DiagramCanvas (Cytoscape render)                      │
│   ├── Legend (portal)                                   │
│   ├── Minimap overlay                                   │
│   ├── DiagramControls (Undo / Redo / Zoom / Fit)        │
│   ├── ConnectDragOverlay (drag-to-connect overlay)      │
│   ├── ElementToolbar (floating, on element click)       │
│   └── ContextMenu (right-click)                         │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ Footer (Direction · Pattern · Expand/Collapse · Export) │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Canvas Features (Diagram Preview)

| # | Feature | Description |
|---|---|---|
| 1 | **Zoom** | Scroll wheel zoom (range 0.1× – 4×) |
| 2 | **Pan** | Click + drag on empty canvas |
| 3 | **Node drag** | Drag any node to reposition; tooltip stays anchored during drag |
| 4 | **Drag-to-connect** | Click + drag from one node to another to create a new edge (uses `ConnectDragOverlay`) |
| 5 | **Right-click context menu** | Different menus for canvas / node / edge / subgraph |
| 6 | **Element toolbar** | Floating toolbar appears on element click — edits label, shape, color, border, etc. |
| 7 | **Multi-select** | `Ctrl/Cmd + Click` to select multiple elements |
| 8 | **Focus + dimming** | Click an element → it focuses; unrelated elements dim |
| 9 | **Edge highlight** | Selecting a node highlights its connected edges |
| 10 | **Expand / Collapse subgraphs** | Toggle subgraph open/closed with auto-layout (`cytoscape-expand-collapse`) |
| 11 | **Go to Code** | Right-click an element → editor jumps to the source line |
| 12 | **Undo / Redo** | All canvas mutations tracked in `useUndoRedo` |
| 13 | **Entrance animation** | Staggered fade-in: nodes first, then edges |
| 14 | **Empty state** | Contextual hints rendered when canvas has no diagram |
| 15 | **Fit to screen** | Auto-fit on diagram change; manual button in `DiagramControls` |
| 16 | **Resize / panel collapse** | Auto re-fits canvas after editor pane collapse (`useCanvasFitOnCollapse`) |
| 17 | **Theme switching** | 10 themes + 20 background-only colors + element-only palettes |
| 18 | **Canvas background patterns** | None / Dots / Grid / Cross / Graph — Fine / Medium / Coarse — opacity 0–100% |
| 19 | **Direction override** | TD / LR / BT / RL via `DirectionPicker` in footer |
| 20 | **Legend (portalled)** | Auto switches between shape-mode and subgraph-mode; color swatch click opens picker |
| 21 | **Minimap overlay** | Diagram minimap for navigation |
| 22 | **Presentation mode** | F11 / Ctrl+Shift+F → fullscreen overlay with auto-hiding controls |
| 23 | **Export pipeline** | PNG (2×) · JPG · SVG · PDF · Clipboard, with 250 px padding + optional pattern composite |
| 24 | **Live tooltip on hover** | Shows full label content on long-text nodes |
| 25 | **Multi-diagram "All Code" view** | When `activeTabIndex === -1`, all diagrams combine into one canvas with colored group nodes |
| 26 | **Auto-run rendering** | Re-renders on every (debounced) code change — no manual Run |
| 27 | **Keyboard shortcuts** | Ctrl+Shift+B (cycle pattern), Ctrl+Shift+C (copy code), F11 (presentation), F8/Shift+F8 (next/prev error) |

### `DiagramCanvasHandle` (imperative API exposed)

```ts
expandAll()
collapseAll()
fitToScreen()
resize()
exportDiagram(format, options)   // PNG / JPG / SVG / PDF / Clipboard
generatePreview({ backgroundColor, scale })
copyToClipboard({ backgroundColor, format })
```

---

## 3. Right-Click Context Menu Features

The right-click menu renders different items depending on what was clicked.

### 3.1 Canvas (empty area) — `CanvasContextMenu`

Defined in `components/editor/ElementToolbar.tsx` (around line 1491).

| Item | Action |
|---|---|
| **Add New Node** | Inserts a new rectangle node at the click location |
| **Add Subgraph** | Creates a new subgraph with one starter node |
| **Fit to Screen** | Zooms / pans canvas to fit the entire diagram |
| **Export Diagram** | Opens the export modal |
| **Copy as Mermaid** | Copies the current diagram's Mermaid source to clipboard |

The menu has a draggable handle at the top and is portalled to `document.body`.

### 3.2 Node — Element Toolbar buttons (acts as right-click menu)

| Item | Action |
|---|---|
| **Shape** | Open shape picker — Rectangle / Circle / Diamond / Stadium / Cylinder / Asymmetric |
| **Color** | Open color picker (with recent colors history, 8 entries) |
| **Label** | Open inline label editor |
| **Border** | Border style — Thin / Normal / Thick / Thin-Dashed / Dashed / Thick-Dashed |
| **Add Child** | Adds a child node and an edge to it |
| **Add Parent** | Adds a parent node and an edge from it |
| **Wrap** | Wraps the node inside a new subgraph |
| **Connect to…** | Starts edge-creation mode from this node |
| **Go to Code** | Jumps the editor to the node's source line |
| **Duplicate** | Duplicates the node (label gets a numeric suffix) |
| **Delete** | Deletes the node (two-click confirm: Delete → Confirm?) |

### 3.3 Edge

| Item | Action |
|---|---|
| **Look** | 18 edge looks — Classic, Smooth, Curved, Dashed, Dotted, Double, Thick, Bezier, Unbundled, Unbundled Multi, Straight, Haystack, Straight Triangle, Segments, Round Segments, Taxi, Round Taxi, Loop |
| **Animate** | Animation speed — None / Slow / Fast |
| **Type** | Edge endpoint type — None / Cross / Double Cross / Point / Double Point / Circle / Double Circle |
| **Color** | Edge color picker |
| **Label** | Edit edge label |
| **Reverse** | Swaps source and target |
| **Dashed / Solid** | Toggle dashed vs solid line style |
| **Go to Code** | Jumps editor to edge's source line |
| **Duplicate** | Duplicates the edge |
| **Delete** | Deletes the edge (two-click confirm) |

### 3.4 Subgraph

| Item | Action |
|---|---|
| **Color** | Subgraph fill / accent color |
| **Label** | Edit subgraph display label |
| **Border** | Border style picker |
| **Edge** | Start drawing an edge from the subgraph |
| **Add Node** | Adds a new node inside the subgraph |
| **Add Group** | Adds a nested subgraph inside this one |
| **Go to Code** | Jumps editor to the subgraph's source range |
| **Duplicate** | Duplicates the subgraph and its contents |
| **Delete** | Deletes the subgraph (two-click confirm) |

### 3.5 Common ContextMenu UX (from `ContextMenu.tsx`)

- Drag handle at the top to reposition the menu
- Submenu support with hover-open + 120 ms close delay
- Inline color-swatch row support inside menu items
- Keyboard navigation — Arrow Up/Down/Left/Right, Enter / Space, Esc
- Auto-close on outside click, Escape, Tab, or scroll
- Viewport clamping — flips left if a submenu would overflow the right edge
- Theme-aware tokens (dark/light) with shadow + border
- Portalled to `document.body` (z-index 9999+)

---

## 4. Footer of Diagram Preview

| Control | Purpose |
|---|---|
| **DirectionPicker** | Override layout direction (TD / LR / BT / RL); resets when diagram's own direction changes |
| **PatternSelector** | Pick canvas background pattern + density + opacity |
| **ExpandCollapseBar** | Expand All / Collapse All for subgraphs |
| **ExportButton** | Opens the full export modal (PNG / JPG / SVG / PDF / Clipboard) |

---

## 5. Header of Diagram Preview

| Control | Purpose |
|---|---|
| **ThemePicker** | Three tabs — Full Themes (10), BG Only (20), Elements (palettes) |
| **Save** | Save current diagram to history (`SaveDiagramModal`) |
| **History** | Open slide-in panel with saved diagrams (`HistoryPanel`) |
