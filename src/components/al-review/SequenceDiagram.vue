<!--
  Step 2 · Sequence diagram for the active flow, rendered with Mermaid.
  Hover a message label to preview its note and I/O; click to open it in the inspector.
  Participant sub-labels and message notes are shown in the hover preview.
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

    <MermaidDiagram
      :code="diagram.code"
      variant="sequence"
      @before-clear="cleanupListeners"
      @rendered="bindInteractions"
    />
  </ReviewSection>
</template>

<script setup>
  import { computed, watch } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { buildSequenceMermaid } from '@/utils/alReview/mermaidBuilders'
  import MermaidDiagram from './MermaidDiagram.vue'
  import ReviewSection from './ReviewSection.vue'

  const props = defineProps({
    flows: { type: Array, required: true },
    activeFlow: { type: Object, required: true },
    functions: { type: Object, required: true },
    selectedFnId: { type: String, default: null },
  })

  const emit = defineEmits(['select-flow', 'open-fn'])

  const tooltip = useFnTooltip()

  const diagram = computed(() => buildSequenceMermaid(props.activeFlow, props.functions))

  let disposers = []
  let messageEls = []

  function cleanupListeners () {
    for (const dispose of disposers) dispose()
    disposers = []
    messageEls = []
    tooltip.hide()
  }

  function addListener (el, event, handler) {
    el.addEventListener(event, handler)
    disposers.push(() => el.removeEventListener(event, handler))
  }

  function syncActiveMessage () {
    for (const { el, meta } of messageEls) {
      el.classList.toggle('is-active', Boolean(props.selectedFnId && meta.msg.fnId === props.selectedFnId))
    }
  }

  function bindInteractions (svgEl) {
    cleanupListeners()

    // Bind participant hover tooltips (Mermaid 13 emits `g.actor-top[data-id]` / `g.actor-bottom[data-id]`).
    const actorByAlias = new Map(diagram.value.participantMeta.map(p => [p.alias, p]))
    const actorGroups = svgEl.querySelectorAll('g.actor-top[data-id], g.actor-bottom[data-id]')
    actorGroups.forEach(el => {
      const alias = el.getAttribute('data-id')
      const actor = alias ? actorByAlias.get(alias) : null
      if (!actor?.sub) return
      el.classList.add('alr-seq-actor')
      const listeners = tooltip.noteListeners({ title: actor.name, text: actor.sub })
      for (const [event, handler] of Object.entries(listeners)) {
        addListener(el, event, handler)
      }
    })

    // Bind message hover tooltips, tone colors, arrowheads, and click-to-inspect.
    // Mermaid 13 wraps each message (label + line/self-loop + arrowheads) in `g.message`.
    const msgGroups = [...svgEl.querySelectorAll('g.message')]

    diagram.value.messageMeta.forEach((meta, idx) => {
      const groupEl = msgGroups[idx]
      if (!groupEl) return

      const toneBase = `var(--alr-${meta.tone})`
      const toneStrong = `var(--alr-${meta.tone}-strong)`

      groupEl.classList.add('alr-seq-msg')
      if (meta.isStd) groupEl.classList.add('is-std')
      groupEl.style.cursor = meta.clickable ? 'pointer' : (meta.fn ? 'help' : 'default')

      const textEl = groupEl.querySelector('text.messageText')
      if (textEl) textEl.style.fill = toneStrong

      groupEl.querySelectorAll('line.messageLine0, line.messageLine1, path.messageLine0, path.messageLine1').forEach(lineEl => {
        lineEl.style.stroke = toneBase
        lineEl.style.strokeWidth = '1.8px'
      })

      groupEl.querySelectorAll('polygon.arrowhead').forEach(headEl => {
        headEl.style.fill = toneBase
        headEl.style.stroke = toneBase
      })

      groupEl.querySelectorAll('polyline.arrowhead').forEach(headEl => {
        headEl.style.stroke = toneBase
      })

      if (meta.fn) {
        const listeners = tooltip.listeners(meta.fn, meta.msg.note)
        for (const [event, handler] of Object.entries(listeners)) {
          addListener(groupEl, event, handler)
        }
      }

      if (meta.clickable) {
        addListener(groupEl, 'click', () => {
          tooltip.hide()
          emit('open-fn', meta.msg.fnId)
        })
      }

      messageEls.push({ el: groupEl, meta })
    })

    syncActiveMessage()
  }

  watch(() => props.selectedFnId, syncActiveMessage)
</script>

<style scoped>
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
</style>
