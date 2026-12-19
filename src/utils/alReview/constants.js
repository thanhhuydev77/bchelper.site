/** Shared constants for the AL Task Review Studio. */

/** Top-level keys of an import/export bundle, with the tone used to show each one. */
export const BUNDLE_KEYS = [
  { key: 'task', tone: 'indigo' },
  { key: 'step1_business', tone: 'blue' },
  { key: 'step1b_schema', tone: 'violet' },
  { key: 'step2_4_5_flows', tone: 'sky' },
]

/** Review checklist shown in the task banner. */
export const CHECKLIST_ITEMS = [
  { id: 's1', label: '1. Business' },
  { id: 's1b', label: '1b. Table/Page' },
  { id: 's2', label: '2. Sequence' },
  { id: 's4', label: '4. Input/Output' },
  { id: 's5', label: '5. Code Flow' },
]

/**
 * Function kinds. `std` (AL built-in) is shown dashed and can only be hovered,
 * every other kind can be opened in the inspector.
 */
export const FN_KINDS = {
  event: { label: 'Event Subscriber', tone: 'sky' },
  new: { label: 'New Procedure', tone: 'indigo' },
  helper: { label: 'Existing Helper', tone: 'emerald' },
  std: { label: 'AL Built-in (read-only)', tone: 'cyan', dashed: true },
}

export function kindTone (kind) {
  return (FN_KINDS[kind] || FN_KINDS.new).tone
}

export function isClickableFn (fn) {
  return Boolean(fn) && fn.kind !== 'std'
}

/** Colors allowed on schema cards; cards without a color cycle through this list. */
export const SCHEMA_COLORS = ['violet', 'sky', 'emerald', 'amber', 'rose']

export const BUSINESS_NODE_TYPES = ['start', 'process', 'decision', 'error', 'success']

/** localStorage keys (kept identical to the original standalone HTML for compatibility). */
export const STORAGE_KEYS = {
  checked: 'al_review_checked',
  task: 'al_review_task_meta',
  business: 'al_review_step1_data',
  schema: 'al_review_schema_data',
  flows: 'al_review_flows_data',
}

export const DOWNLOAD_NAMES = {
  template: 'al_task_review_template.json',
  current: 'al_task_review.json',
  guide: 'al_review_json_guide.md',
}
