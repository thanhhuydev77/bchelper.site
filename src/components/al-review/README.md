# AL Task Review Studio

Page: `src/pages/ALTaskReview.vue` (route `/ALTaskReview`).
Reviews an AL change in 5 steps: **1 business flow · 2 scope mindmap · 3 sequence · 4 input/output · 5 code flow**, isolated per `task.taskId` + `task.revision`.

## Where things live

| Concern | File |
| --- | --- |
| Default sample bundle (Warehouse Shipment) | `src/data/alReview/defaultBundle.js` |
| Constants (keys, outcomes, checklist questions, kinds, storage) | `src/utils/alReview/constants.js` |
| Strict JSON-path validators | `src/utils/alReview/validators.js` |
| Step 1, 2, 3 (`treeView` & legacy sequence) & 5 Mermaid builders (incl. CFG reconnection) | `src/utils/alReview/mermaidBuilders.js` |
| Step 3 Sequence call-tree builder | `src/utils/alReview/sequenceTree.js` |
| Lazy Mermaid renderer & dark-mode watcher | `src/utils/alReview/mermaidRenderer.js` |
| Concise Markdown guide for JSON import | `src/utils/alReview/jsonGuide.js` |
| Session store (versioned record `al_review_session_v2`, import preview, outcome) | `src/composables/useAlReviewStore.js` |
| Shared hover preview | `src/composables/useFnTooltip.js` |
| Tone colors and shared `alr-*` classes | `src/styles/al-review.scss` |

## Components

| Component | Role |
| --- | --- |
| `ReviewSection` | Card shell for every step (badge, title, actions, controlled collapse) |
| `TaskBanner` | Task title/identity, checklist with review questions, Review Outcome (`Pending`/`Approved`/`Changes requested`/`Blocked`), findings & evidence |
| `MermaidDiagram` | Shared Mermaid SVG renderer (lazy-load, theme-aware, zoom `50%–250%`, `Ctrl/Cmd + scroll`, drag-to-pan) |
| `BusinessFlowDiagram` | Step 1: business flowchart rendered with Mermaid (auto-collapses when `1. Business` is ticked) |
| `ScopeMindmapDiagram` | Step 2: scope mindmap showing object names colored by status (`added`/`modified`/`deleted`), auto-collapses when `2. Scope` is ticked, click for code changes |
| `ScopeCodeDrawer` | Slide-over showing related AL code changes / diff when clicking a scope node |
| `SequenceDiagram` | Step 3: Mermaid v13 `treeView` call tree at Page/Codeunit level (muted standard rows, zoom/pan, hover I/O, click custom step to inspect, no `Step N:` prefix) |
| `KindLegend` | Color legend for function kinds |
| `FnTooltip` | Floating preview (scope object details with only changed PK/Page sections, notes, Step 4 I/O without side-effects), rendered once per page |
| `InspectorDrawer` | Full-size detail modal with compact `Call path` bar showing Code Flow (left), Input/Output (top-right), and AL Code (bottom-right) simultaneously |
| `IoContract` | Step 4: inputs, outputs, and conditional red `Commit()` warning |
| `CodeFlowNodes` | Step 5: control-flow graph (`fn.cfg`) rendered with Mermaid |
| `AlCodeBlock` | Highlighted AL snippet with copy |
| `ImportBundleDialog` | Two-mode import (`Open task` / `Update current task`) with live section preview, export, guide & reset |

## Persistence

Active session (`identity`, `bundle`, `checkedSteps`, `outcome`, `findings`, `evidenceUrl`) is saved atomically in `localStorage` under `al_review_session_v2`. If that key is missing, valid legacy keys (`al_review_*`) are recovered once with a fresh checklist and `Pending` outcome.
