/** Shared constants for the AL Task Review Studio. */

/** Top-level keys of an import/export bundle, with the tone used to show each one. */
export const BUNDLE_KEYS = [
  { key: 'task', tone: 'indigo' },
  { key: 'step1_business', tone: 'blue' },
  { key: 'step1_scope', tone: 'emerald' },
  { key: 'step2_4_5_flows', tone: 'sky' },
]

/** Review checklist shown in the task banner. */
export const CHECKLIST_ITEMS = [
  { id: 's1', label: '1. Business' },
  { id: 's0', label: '2. Scope' },
  { id: 's2', label: '3. Sequence' },
  { id: 's4', label: '4. Input/Output' },
  { id: 's5', label: '5. Code Flow' },
]

/** Ordered object categories shown in the Step 1 Scope Mindmap. */
export const SCOPE_CATEGORIES = [
  { type: 'table', label: 'Table', tone: 'violet' },
  { type: 'page', label: 'Page', tone: 'sky' },
  { type: 'event', label: 'Event', tone: 'amber' },
  { type: 'codeunit', label: 'Codeunit', tone: 'indigo' },
  { type: 'permission', label: 'Permission', tone: 'emerald' },
]

export const SCOPE_CATEGORY_TYPES = Object.fromEntries(
  SCOPE_CATEGORIES.map(category => [category.type, category]),
)

/** Change-status colors for Step 1 Scope Mindmap object nodes. */
export const SCOPE_STATUS_META = {
  added: { label: 'Thêm mới', tone: 'emerald' },
  modified: { label: 'Sửa', tone: 'amber' },
  deleted: { label: 'Xoá', tone: 'rose' },
}

export function resolveScopeStatus (status) {
  const raw = String(status || '').trim().toLowerCase()
  if (raw === 'added' || raw === 'new' || raw === 'add' || raw === 'created') return 'added'
  if (raw === 'deleted' || raw === 'removed' || raw === 'delete' || raw === 'remove') return 'deleted'
  return 'modified'
}

/**
 * Function kinds. `std` (AL built-in) is shown dashed and can only be hovered,
 * every other kind can be opened in the inspector.
 */
export const FN_KINDS = {
  event: { label: 'Event Subscriber', tone: 'sky' },
  new: { label: 'New Procedure', tone: 'indigo' },
  helper: { label: 'Helper', tone: 'emerald' },
  std: { label: 'Standard / Base App (read-only)', tone: 'slate', dashed: true },
}

export function kindTone (kind) {
  return (FN_KINDS[kind] || FN_KINDS.new).tone
}

export function isClickableFn (fn) {
  return Boolean(fn) && fn.kind !== 'std'
}

/** Column categories & tones for Sequence Diagram participants. */
export const PARTICIPANT_KINDS = {
  std_page: { label: 'Standard Page', tone: 'slate', muted: true },
  custom_page: { label: 'Custom Page', tone: 'sky' },
  std_codeunit: { label: 'Standard Codeunit', tone: 'slate', muted: true },
  custom_codeunit: { label: 'Custom Codeunit', tone: 'emerald' },
  table: { label: 'Table', tone: 'violet' },
  other: { label: 'Object', tone: 'slate' },
}

const PARTICIPANT_KIND_ALIASES = {
  std_page: 'std_page',
  standard_page: 'std_page',
  page_std: 'std_page',
  custom_page: 'custom_page',
  page_custom: 'custom_page',
  table: 'table',
  std_codeunit: 'std_codeunit',
  standard_codeunit: 'std_codeunit',
  codeunit_std: 'std_codeunit',
  std: 'std_codeunit',
  custom_codeunit: 'custom_codeunit',
  codeunit_custom: 'custom_codeunit',
  custom: 'custom_codeunit',
  other: 'other',
}

function isCustomObjectId (text, kindPattern) {
  const match = text.match(kindPattern)
  const id = match ? Number(match[1]) : null
  return id !== null && id >= 50_000 && id <= 99_999
}

function classifyPageParticipant (text) {
  return (/\bcustom\b/i.test(text) || isCustomObjectId(text, /\bpage\s+(\d+)\b/i))
    ? 'custom_page'
    : 'std_page'
}

/** Resolves a sequence participant's category from explicit `kind` or `sub`/`name` heuristics. */
export function resolveParticipantKind (participant) {
  const explicit = String(participant?.kind || '').trim().toLowerCase()
  const text = `${participant?.sub || ''} ${participant?.name || ''}`

  if (explicit === 'page') return classifyPageParticipant(text)
  if (explicit && PARTICIPANT_KIND_ALIASES[explicit]) {
    return PARTICIPANT_KIND_ALIASES[explicit]
  }

  if (/\btable(\s*ext(ension)?)?\b/i.test(text)) return 'table'
  if (/\bpage(\s*ext(ension)?)?\b/i.test(text)) return classifyPageParticipant(text)

  if (/\bcustom\b/i.test(text) || /\beventsub\b/i.test(text) || isCustomObjectId(text, /\b(?:codeunit|cu)\s+(\d+)\b/i)) {
    return 'custom_codeunit'
  }
  if (/\bcodeunit\b|\bcu\s*\d+/i.test(text)) return 'std_codeunit'
  return 'other'
}

export const BUSINESS_NODE_TYPES = ['start', 'process', 'decision', 'error', 'success']

/** localStorage keys (kept identical to the original standalone HTML for compatibility). */
export const STORAGE_KEYS = {
  checked: 'al_review_checked',
  task: 'al_review_task_meta',
  scope: 'al_review_step1_scope_data',
  business: 'al_review_step1_data',
  flows: 'al_review_flows_data',
}

export const DOWNLOAD_NAMES = {
  template: 'al_task_review_template.json',
  current: 'al_task_review.json',
  guide: 'al_review_json_guide.md',
}
