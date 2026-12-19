<!--
  Floating Step 4 preview (Input / Output / side-effects) that follows the cursor.
  Driven by composables/useFnTooltip.js; render it once per page.
-->
<template>
  <Teleport to="body">
    <div
      ref="el"
      aria-hidden="true"
      class="fn-tooltip"
      :class="{ 'is-visible': tooltipState.visible }"
      :style="position"
    >
      <template v-if="fn">
        <div class="fn-tooltip__head">
          <span class="fn-tooltip__name alr-mono">{{ fn.name }}</span>
        </div>

        <div v-if="note?.text" class="fn-tooltip__lead">{{ note.text }}</div>

        <div class="fn-tooltip__group">
          <div class="fn-tooltip__label">Input</div>
          <div v-for="input in fn.inputs || []" :key="input.name" class="fn-tooltip__row">
            <span class="alr-mono" :class="input.isVar ? 'is-var' : 'is-input'">
              {{ input.isVar ? 'var ' : '' }}{{ input.name }}
            </span>
            <span class="fn-tooltip__type">{{ input.type }}</span>
          </div>
        </div>

        <div class="fn-tooltip__group">
          <div class="fn-tooltip__label">Output</div>
          <div v-for="output in fn.outputs || []" :key="output.name" class="fn-tooltip__row">
            <span class="alr-mono is-output">{{ output.name }}</span>
            <span class="fn-tooltip__type">{{ output.type }}</span>
          </div>
        </div>

        <div class="fn-tooltip__effects">
          Side-effect: <span>{{ (fn.sideEffects || []).join(' · ') }}</span>
        </div>

        <div v-if="isClickableFn(fn)" class="fn-tooltip__hint alr-tone-sky">
          Click to open I/O &amp; Recursive Code Flow →
        </div>
        <div v-else class="fn-tooltip__hint alr-tone-cyan">AL Built-in (hover only)</div>
      </template>

      <template v-else-if="note">
        <div class="fn-tooltip__head">
          <span class="fn-tooltip__name">{{ note.title }}</span>
        </div>
        <div class="fn-tooltip__note">{{ note.text }}</div>
      </template>
    </div>
  </Teleport>
</template>

<script setup>
  import { useElementSize } from '@vueuse/core'
  import { computed, ref } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { isClickableFn } from '@/utils/alReview/constants'

  const CURSOR_OFFSET = 16
  const VIEWPORT_MARGIN = 12

  const { tooltipState } = useFnTooltip()
  const el = ref(null)
  const { width, height } = useElementSize(el)

  const fn = computed(() => tooltipState.fn)
  const note = computed(() => tooltipState.note)

  /** Places the tooltip next to the cursor, flipping when it would leave the viewport. */
  const position = computed(() => {
    const w = width.value || 320
    const h = height.value || 180
    let left = tooltipState.x + CURSOR_OFFSET
    let top = tooltipState.y + CURSOR_OFFSET
    if (left + w > window.innerWidth - VIEWPORT_MARGIN) left = tooltipState.x - w - CURSOR_OFFSET
    if (top + h > window.innerHeight - VIEWPORT_MARGIN) top = tooltipState.y - h - CURSOR_OFFSET
    return { left: `${Math.max(8, left)}px`, top: `${Math.max(8, top)}px` }
  })
</script>

<style scoped>
.fn-tooltip {
  position: fixed;
  z-index: 1100;
  max-width: 340px;
  padding: 14px;
  border-radius: 12px;
  font-size: 0.75rem;
  color: var(--text-primary);
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  pointer-events: none;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.12s ease, transform 0.12s ease;
}

.fn-tooltip.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.fn-tooltip__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-color);
}

.fn-tooltip__name {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fn-tooltip__group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}

.fn-tooltip__label {
  font-size: 0.63rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.fn-tooltip__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.7rem;
}

.fn-tooltip__type {
  font-size: 0.63rem;
  text-align: right;
  color: var(--text-muted);
}

.is-input { color: var(--text-secondary); }
.is-var { font-weight: 600; color: var(--alr-amber-strong); }
.is-output { font-weight: 600; color: var(--alr-emerald-strong); }

.fn-tooltip__effects {
  padding-top: 6px;
  font-size: 0.63rem;
  color: var(--text-muted);
  border-top: 1px solid var(--border-color);
}

.fn-tooltip__effects span {
  color: var(--text-secondary);
}

.fn-tooltip__lead {
  margin-bottom: 8px;
  font-size: 0.72rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.fn-tooltip__note {
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.fn-tooltip__hint {
  margin-top: 8px;
  font-size: 0.63rem;
  font-weight: 500;
  color: var(--tone-strong);
}
</style>
