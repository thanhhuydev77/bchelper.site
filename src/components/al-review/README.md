# AL Task Review Studio

Page: `src/pages/ALTaskReview.vue` (route `/ALTaskReview`).
It reviews an AL change in 5 steps: 1 business flow · 2 scope mindmap · 3 sequence · 4 input/output · 5 code flow.

## Where things live

| Concern | File |
| --- | --- |
| Sample data (the default bundle) | `src/data/alReview/defaultBundle.js` |
| Constants (bundle keys, checklist, function kinds, storage keys) | `src/utils/alReview/constants.js` |
| Validation of each bundle section | `src/utils/alReview/validators.js` |
| Step 1, 2, 3 & 5 Mermaid builders | `src/utils/alReview/mermaidBuilders.js` |
| Lazy Mermaid renderer & dark-mode watcher | `src/utils/alReview/mermaidRenderer.js` |
| Markdown guide for the JSON format | `src/utils/alReview/jsonGuide.js` |
| State, localStorage, import / export, inspector navigation | `src/composables/useAlReviewStore.js` |
| Shared hover preview (Step 4) | `src/composables/useFnTooltip.js` |
| Tone colors and shared `alr-*` classes | `src/styles/al-review.scss` |

## Components

| Component | Role |
| --- | --- |
| `ReviewSection` | Card shell for every step (badge, title, actions, collapse) |
| `TaskBanner` | Task title/metadata and the review checklist |
| `MermaidDiagram` | Shared Mermaid SVG renderer (lazy-load, theme-aware, zoom `50%–250%`, `Ctrl/Cmd + scroll`, drag-to-pan) |
| `BusinessFlowDiagram` | Step 1: business flowchart rendered with Mermaid (auto-collapses when `1. Business` is ticked) |
| `ScopeMindmapDiagram` | Step 2: scope mindmap showing object names colored by status (`added`/`modified`/`deleted`), auto-collapses when `2. Scope` is ticked, click for code changes |
| `ScopeCodeDrawer` | Slide-over showing related AL code changes / diff when clicking a scope node |
| `SequenceDiagram` | Step 3: main-flow sequence diagram (Page/Codeunit level, muted standard columns/steps, no `Step N:` prefix) |
| `KindLegend` | Color legend for function kinds |
| `FnTooltip` | Floating preview (scope object details with only changed PK/Page sections, notes, Step 4 I/O without side-effects), rendered once per page |
| `InspectorDrawer` | Full-size detail modal with compact `Call path` bar showing Code Flow (left), Input/Output (top-right), and AL Code (bottom-right) simultaneously |
| `IoContract` | Step 4: inputs, outputs, and conditional red `Commit()` warning |
| `CodeFlowNodes` | Step 5: control-flow graph (`fn.cfg`) rendered with Mermaid |
| `AlCodeBlock` | Highlighted AL snippet with copy |
| `ImportBundleDialog` | Import / export the JSON bundle |

## Data flow

- The page reads the store and passes data to the step components as props; they emit events (`open-fn`, `select-flow`, `toggle`, `navigate`...) and the page calls the store.
- `ImportBundleDialog` uses the store directly, since everything it does is bundle I/O.
- Anything can show the hover preview with `v-on="tooltip.listeners(fn)"` from `useFnTooltip()`.

## Common changes

- **New field in the bundle**: add it to `defaultBundle.js`, validate it in `validators.js` if it is required, then render it in the matching component.
- **New function kind**: add it to `FN_KINDS` in `constants.js` (the legend, chips and cards follow automatically).
- **New bundle section**: add the key to `BUNDLE_KEYS`, a validator to `SECTION_VALIDATORS`, a storage key, and handle it in `importBundle()` / `getCurrentBundle()`.
- **Colors**: change the tone map at the top of `al-review.scss`; light / dark follows the app theme.

localStorage keys match the original standalone HTML (`al_review_*`), so data saved there is picked up here.
