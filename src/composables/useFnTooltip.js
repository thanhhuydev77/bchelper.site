/**
 * Shared floating hover preview, rendered once per page by <FnTooltip>.
 *
 * Three kinds of content:
 *  - a function's Input / Output (Step 4): `v-on="tooltip.listeners(fn)"`,
 *    or `v-on="tooltip.listeners(fn, text)"` to show a short note above the I/O
 *  - a short note, e.g. a sub-label: `v-on="tooltip.noteListeners({ title, text })"`
 *  - a scope mindmap object (Step 1): `v-on="tooltip.scopeListeners(scopeItem)"`
 */
import { reactive } from 'vue'

const tooltipState = reactive({
  visible: false,
  fn: null,
  note: null,
  scopeItem: null,
  x: 0,
  y: 0,
})

function move (event) {
  tooltipState.x = event.clientX
  tooltipState.y = event.clientY
}

function open (event, { fn = null, note = null, scopeItem = null }) {
  tooltipState.fn = fn
  tooltipState.note = note
  tooltipState.scopeItem = scopeItem
  move(event)
  tooltipState.visible = true
}

function show (event, fn, noteText = '') {
  if (fn) open(event, { fn, note: noteText ? { text: noteText } : null })
}

function showNote (event, note) {
  if (note?.text) open(event, { note })
}

function showScope (event, scopeItem) {
  if (scopeItem?.name) open(event, { scopeItem })
}

function hide () {
  tooltipState.visible = false
}

/** Event listeners to spread on a hover target that previews a function (and an optional note). */
function listeners (fn, noteText = '') {
  return {
    mouseenter: event => show(event, fn, noteText),
    mousemove: move,
    mouseleave: hide,
  }
}

/** Event listeners to spread on a hover target that previews a note `{ title, text }`. */
function noteListeners (note) {
  return {
    mouseenter: event => showNote(event, note),
    mousemove: move,
    mouseleave: hide,
  }
}

/** Event listeners to spread on a hover target that previews a scope object. */
function scopeListeners (scopeItem) {
  return {
    mouseenter: event => showScope(event, scopeItem),
    mousemove: move,
    mouseleave: hide,
  }
}

export function useFnTooltip () {
  return { tooltipState, show, showNote, showScope, move, hide, listeners, noteListeners, scopeListeners }
}
