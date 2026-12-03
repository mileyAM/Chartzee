# Chartzee

**Ideas, Data & Visual Clarity** — a local-first visual studio for turning raw tables, roadmaps, and hierarchical outlines into interactive charts, unified dashboards, timelines, editable data grids, and mind maps.

---

## Key Features

- **Zero-Fabrication Data Engine**: Parses CSV, TSV, Markdown tables, JSON arrays, and bulleted outlines while preserving exact supplied values and surfacing missing-cell diagnostics (`Fill with 0 / N/A`, `Drop Incomplete Rows`, or `Keep as Null`).
- **5 Integrated Studio Views**:
  - **Interactive Charts**: Grouped/stacked bar charts (with negative-value baseline support), line & area charts, pie/donut charts (including 100% single-slice rendering), and numeric/categorical scatter plots with optional data labels.
  - **Unified Dashboard**: KPI cards, primary trend/bar chart, share distribution, and cross-filtered comparison grid synchronized from one dataset.
  - **Chronological Timeline**: Milestone roadmap with dynamic status filter pills and customizable column mapping (`Date`, `Milestone`, `Category`, `Status`).
  - **Editable Data Grid**: Inline cell editing, add/delete row controls, sorting, search, and click-to-cross-filter category cells.
  - **Interactive Mind Map**: Automatic radial/hierarchical layout for outlines and JSON graphs, drag-and-drop node positioning, zoom/pan, node notes, and color customization synced back to the source outline.
- **Plain-English Recommendations**: Automatically inspects column types and dimensions to suggest the clearest visual representations.
- **Theme-Accurate Exports & Local Persistence**:
  - Export **SVG** and **High-DPI PNG** with resolved CSS custom properties for both Midnight Dark and Cloud Light themes, plus one-click clipboard copy.
  - Export **RFC-4180 CSV** and portable `.chartzee.json` project snapshots.
  - Debounced local auto-save with multi-project management (Update Active / Save as New / Import / Delete).
- **Accessible 3-Column Studio**: Collapsible left Source Panel (with drag-and-drop file import) and right Contextual Inspector, WCAG 2.1 roles/labels, and responsive tablet/mobile layouts.

---

## Supported Input Formats

| Format | Extensions | Detected Mode |
| --- | --- | --- |
| Comma / Semicolon Separated Values | `.csv`, `.txt` | Tabular / Timeline |
| Tab-Separated Values | `.tsv`, `.txt` | Tabular / Timeline |
| Markdown Pipe Tables (`\| Col \| Val \|`) | `.md`, `.txt` | Tabular |
| JSON Array of Objects (`[{ ... }]`) | `.json` | Tabular |
| Markdown Headings & Indented Bullets (`#`, `-`, `*`) | `.md`, `.txt` | Mind Map |
| Mind Map Graph JSON (`{ "nodes": [...], "edges": [...] }`) | `.json` | Mind Map |

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Z` / `Cmd + Z` | Undo last workspace change (outside text inputs) |
| `Ctrl + Y` / `Ctrl + Shift + Z` / `Cmd + Shift + Z` | Redo workspace change (outside text inputs) |
| `Ctrl + S` / `Cmd + S` | Save current workspace snapshot to local storage |
| `Escape` | Close active modal or exit fullscreen canvas |

---

## Local Development

### Prerequisites
- Node.js 20+ and npm

### Setup & Run
```bash
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (default `http://localhost:5173`).

---

## Verification & Quality Checks

```bash
# Run linter (Oxlint)
npm run lint

# Run parser, serialization, and recommendation unit tests
npm test

# Build production bundle
npm run build

# Run full verification suite (lint + test + build)
npm run check
```

To preview the production build locally:
```bash
npm run preview
```

---

## Static Deployment

Chartzee is a pure client-side React + Vite application (`dist/` output) with zero backend dependencies, so it deploys cleanly to any static host:

- **Vercel**: Connect the repository, set Framework Preset to **Vite**, Build Command to `npm run build`, and Output Directory to `dist`.
- **Netlify**: Connect the repository, set Build Command to `npm run build`, and Publish Directory to `dist`.
- **Cloudflare Pages**: Connect the repository, set Framework Preset to **Vite**, Build Command to `npm run build`, and Build Output Directory to `dist`.

---

## Project Structure

```text
public/              Official Chartzee brand icons, logos, and favicon
src/
  components/
    Canvas/          VisualizationCanvas container & view switcher
    Inspector/       ContextualControls right inspector panel
    Modals/          ExamplesModal, ExportModal, ProjectManagerModal
    Sidebar/         SourcePanel (raw input, drag-and-drop, suggestions, data health)
    Visualizers/     InteractiveChart, DashboardView, TimelineView, ComparisonTableView, MindMapView
    BrandLogo.jsx    Official Chartzee brand lockup
    ErrorBoundary.jsx Workspace & canvas error recovery boundary
    Header.jsx       Top studio toolbar
  constants/         Color palettes & built-in sample datasets
  utils/             dataParser.js (parsing/layout/serialization) & exporter.js (SVG/PNG/CSV/JSON)
test-chartzee.js     Node verification suite
```
