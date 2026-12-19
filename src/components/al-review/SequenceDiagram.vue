<!--
  Step 2 · Sequence diagram for the active flow.
  Hover a message card to preview its note and I/O; click to open it in the inspector.
  Participant sub-labels and message notes are only shown in the hover preview.
-->
<template>
  <ReviewSection step="2" title="Sequence Diagrams by Flow" tone="sky">
    <template #actions>
      <div aria-label="Flows" class="alr-seg alr-tone-sky" role="tablist">
        <button
          v-for="flow in flows"
          :key="flow.id"
          :aria-selected="String(flow.id === activeFlow.id)"
          class="alr-seg__btn"
          :class="{ 'is-active': flow.id === activeFlow.id }"
          role="tab"
          type="button"
          @click="emit('select-flow', flow.id)"
        >
          {{ flow.tabLabel }}
        </button>
      </div>
    </template>

    <template #subheader>
      <div class="flow-meta">
        <span>{{ activeFlow.description || '' }}</span>
        <span class="flow-meta__count alr-mono">
          {{ activeFlow.participants.length }} objects · {{ activeFlow.messages.length }} steps
        </span>
      </div>
    </template>

    <div class="seq-scroll">
      <div class="seq-canvas">
        <div class="seq-participants" :style="{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }">
          <!-- The sub-label (object type / id) is shown in the floating preview on hover. -->
          <div
            v-for="p in activeFlow.participants"
            :key="p.id || p.name"
            class="seq-participant"
            :class="{ 'has-sub': p.sub }"
            v-on="p.sub ? tooltip.noteListeners({ title: p.name, text: p.sub }) : {}"
          >
            <div class="seq-participant__name">{{ p.name }}</div>
          </div>
        </div>

        <div class="seq-body">
          <div
            v-for="(left, idx) in lifelines"
            :key="idx"
            class="seq-lifeline"
            :style="{ left: `${left}%` }"
          />

          <div class="seq-rows">
            <div v-for="row in rows" :key="row.key" class="seq-row">
              <div
                v-if="!row.isSelf"
                class="seq-arrow"
                :class="{ 'is-left': !row.goingRight }"
                :style="{ left: `${row.startPct}%`, width: `${row.endPct - row.startPct}%` }"
              >
                <span class="seq-arrow__head" />
              </div>
              <div v-else class="seq-self-loop" :style="{ left: `${row.selfLoopPct}%` }" />

              <button
                class="seq-msg alr-soft"
                :class="[`alr-tone-${row.tone}`, { 'is-active': row.msg.fnId === selectedFnId, 'is-dashed': row.msg.kind === 'std' }]"
                :style="{ left: `calc(${row.boxLeftPct}% + 10px)`, width: `calc(${row.widthPct}% - 20px)` }"
                type="button"
                v-on="tooltip.listeners(row.fn, row.msg.note)"
                @click="onOpen(row.msg.fnId)"
              >
                <span class="seq-msg__top">
                  <span class="seq-msg__step">
                    <span class="alr-dot" />
                    Step {{ row.msg.step || '' }}
                  </span>
                  <span class="seq-msg__flags">
                    <span v-if="row.hasVar" class="alr-chip alr-tone-amber">var</span>
                    <span class="alr-muted">↗</span>
                  </span>
                </span>
                <span class="seq-msg__label alr-mono">{{ row.msg.label }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ReviewSection>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { kindTone } from '@/utils/alReview/constants'
  import ReviewSection from './ReviewSection.vue'

  const props = defineProps({
    flows: { type: Array, required: true },
    activeFlow: { type: Object, required: true },
    functions: { type: Object, required: true },
    selectedFnId: { type: String, default: null },
  })

  const emit = defineEmits(['select-flow', 'open-fn'])

  const tooltip = useFnTooltip()

  const columnCount = computed(() => props.activeFlow.participants.length)
  const colPct = computed(() => 100 / columnCount.value)
  /** Horizontal center (in %) of participant `idx`. */
  const centerOf = idx => colPct.value * idx + colPct.value / 2

  const lifelines = computed(() => props.activeFlow.participants.map((_, idx) => centerOf(idx)))

  const rows = computed(() => props.activeFlow.messages.map((msg, idx) => {
    const fn = props.functions[msg.fnId]
    const isSelf = msg.from === msg.to
    const startPct = centerOf(Math.min(msg.from, msg.to))
    const endPct = centerOf(Math.max(msg.from, msg.to))
    const widthPct = Math.max(endPct - startPct, colPct.value * 0.62)
    const boxLeftPct = isSelf
      ? Math.min(Math.max(centerOf(msg.from) - widthPct / 2, 2), 98 - widthPct)
      : startPct

    return {
      key: msg.id || idx,
      msg,
      fn,
      tone: kindTone(msg.kind),
      isSelf,
      goingRight: msg.to >= msg.from,
      startPct,
      endPct,
      widthPct,
      boxLeftPct,
      selfLoopPct: centerOf(msg.from) + 12,
      hasVar: Boolean(fn?.inputs?.some(i => i.isVar)),
    }
  }))

  function onOpen (fnId) {
    tooltip.hide()
    emit('open-fn', fnId)
  }
</script>

<style scoped>
.hint {
  font-weight: 500;
}

.hint--hover { color: var(--alr-amber-strong); }
.hint--click { color: var(--alr-sky-strong); }

.flow-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-color);
}

.flow-meta__count {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.seq-scroll {
  overflow-x: auto;
}

.seq-canvas {
  min-width: 680px;
}

.seq-participants {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 12px;
}

.seq-participant {
  padding: 10px 12px;
  border-radius: 8px;
  text-align: center;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.seq-participant.has-sub {
  cursor: help;
  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
}

.seq-participant.has-sub:hover {
  transform: translateY(-2px);
  border-color: var(--alr-sky);
  box-shadow: 0 10px 25px -10px color-mix(in srgb, var(--alr-sky) 45%, transparent);
}

.seq-participant__name {
  font-size: 0.75rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seq-body {
  position: relative;
  padding: 16px 0 12px;
}

.seq-lifeline {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: 2px dashed var(--border-color);
  pointer-events: none;
}

.seq-rows {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.seq-row {
  position: relative;
  display: flex;
  align-items: center;
  height: 96px;
}

.seq-arrow {
  position: absolute;
  top: 50%;
  height: 2px;
  transform: translateY(-50%);
  background-color: var(--border-hover);
  pointer-events: none;
}

.seq-arrow__head {
  position: absolute;
  top: 50%;
  right: 0;
  width: 10px;
  height: 10px;
  border-top: 2px solid var(--border-hover);
  border-right: 2px solid var(--border-hover);
  transform: translateY(-50%) rotate(45deg);
}

.seq-arrow.is-left .seq-arrow__head {
  right: auto;
  left: 0;
  transform: translateY(-50%) rotate(-135deg);
}

.seq-self-loop {
  position: absolute;
  top: 50%;
  width: 24px;
  height: 48px;
  transform: translateY(-50%);
  border: 2px solid var(--border-hover);
  border-left: 0;
  border-radius: 0 8px 8px 0;
  pointer-events: none;
}

.seq-msg {
  position: absolute;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-width: 190px;
  max-width: 340px;
  padding: 8px 12px;
  border-radius: 8px;
  text-align: left;
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
}

.seq-msg:hover {
  transform: translateY(-2px);
  border-color: var(--tone);
  box-shadow: 0 10px 25px -10px color-mix(in srgb, var(--alr-sky) 45%, transparent);
}

.seq-msg.is-active {
  box-shadow: 0 0 0 2px var(--alr-sky), 0 10px 25px -10px color-mix(in srgb, var(--alr-sky) 50%, transparent);
}

.seq-msg.is-dashed {
  border-style: dashed;
}

.seq-msg__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.seq-msg__step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.63rem;
  font-weight: 700;
  color: var(--text-muted);
}

.seq-msg__flags {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.63rem;
}

.seq-msg__label {
  font-size: 0.75rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
