# CallGraph Explorer

**Overview**
- A front-end tool to visualize and query IAR EWARM call graph `.cgx` (XML) files as an interactive tree.
- Supports name-based search with auto-expansion to the target node; shows per-function stack usage; detects recursion; provides entry-point and function counts.
- Example data is available at `test/out.cgx.txt`.

**Run Locally**
- Prerequisites: `Node.js`
- Install dependencies: `npm install`
- Start dev server: `npm run dev` (default `http://localhost:3000`)
- In the page, click “Browse Files” and choose a `.cgx` or `.xml` file.

**Features**
- Tree visualization: expand from entry functions down the call hierarchy; toggle expand/collapse per node.
- Search-driven expansion: type a function name to highlight and auto-expand to it.
- Stack usage badges: color-coded thresholds (>100 orange, >500 red).
- Recursion detection: indicate self-calls/cycles and prevent infinite expansion.
- Statistics: total function count and number of entry points.

**Architecture**
- Front-end stack: `React` + `TypeScript` + `Vite`; styling uses local `Tailwind CSS` (no CDN); icons use `lucide-react`.
- Components: recursive node renderer `components/TreeNode.tsx` (`components/TreeNode.tsx:15`) with expand toggling, stack badges, and recursion hints.
- Services:
  - XML parser `parseCallGraphXml` (`services/xmlParser.ts:3`) uses browser `DOMParser` to parse `.cgx` XML and build the call graph.
  - Path computation `getPathToRoots` (`services/xmlParser.ts:79`) traces from a target node up to all roots for search auto-expansion.
- Page logic: upload, search, and UI state in `App.tsx` (`App.tsx:16`, `App.tsx:59`).
- Data model: `types.ts` defines `FunctionNode`/`CallGraphData` (`types.ts:1`, `types.ts:10`), stores nodes in `Map<string, FunctionNode>` and entry points in `roots: string[]`.

**Principles**
- Parse `<function>` nodes: read `id/name/address/stack` and `<callee>` lists to model calls.
- Build reverse references: traverse all `callees` and populate each callee’s `callers` for upward traversal.
- Determine roots: include explicit `<root>` tags when present; otherwise any function with no callers is considered an entry point.
- Tree rendering and interaction: render all roots; clicking expands direct callees; show recursion hints on cyclic paths and stop expanding further.
- Search and auto-expansion: prefer exact match, then substring; once matched, compute the “path to roots” and add those IDs to the expansion set.
- Stack usage visualization: parse `stack` as numbers and color by threshold to highlight high-consumption functions.

**Tailwind CSS (No CDN)**
- Tailwind is integrated locally via PostCSS and a Tailwind config; the CDN script is not used.
- Files:
  - `postcss.config.cjs` with `tailwindcss` and `autoprefixer` plugins.
  - `tailwind.config.cjs` with `content: ['./index.html', './**/*.{ts,tsx}']`.
  - `index.css` containing `@tailwind base; @tailwind components; @tailwind utilities;` and linked from `index.html`.

**Notes**
- `.cgx` is XML and may vary slightly across IAR versions; this implementation parses functions and call relationships.
- If there are no explicit roots and every function is called by another, roots may be empty or cyclic.
- Very large graphs can be heavy to render; use search to focus navigation.
