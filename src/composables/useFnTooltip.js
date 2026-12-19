/**
 * Shared hover tooltip that previews a function's Input / Output (Step 4).
 *
 * Any element can opt in with `v-on="tooltip.listeners(fn)"`; the single
 * <FnTooltip> rendered by the page reads this state.
 */
import { reactive } from 'vue'

const tooltipState = reactive({
  visible: false,
  fn: null,
  x: 0,
  y: 0,
})

function show (event, fn) {
  if (!fn) return
  tooltipState.fn = fn
  move(event)
  tooltipState.visible = true
}

function move (event) {
  tooltipState.x = event.clientX
  tooltipState.y = event.clientY
}

function hide () {
  tooltipState.visible = false
}

/** Event listeners to spread on a hover target. */
function listeners (fn) {
  return {
    mouseenter: event => show(event, fn),
    mousemove: move,
    mouseleave: hide,
  }
}

export function useFnTooltip () {
  return { tooltipState, show, move, hide, listeners }
}
