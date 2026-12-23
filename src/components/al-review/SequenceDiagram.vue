<!--
  Step 3 · Sequence Call Tree rendered with Mermaid v13's native `treeView` diagram.
  Hover a row to preview its note and I/O; click a custom step to open it in the Inspector.
-->
<template>
  <ReviewSection step="3" title="Sequence Tree by Flow" tone="sky">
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
        <div class="flow-meta__right">
          <div v-if="activeParticipantKinds.length" class="flow-col-legend">
            <span
              v-for="item in activeParticipantKinds"
              :key="item.kind"
              class="flow-col-legend__item"
              :class="[`alr-tone-${item.tone}`, { 'is-muted': Boolean(item.muted) }]"
            >
              <span class="alr-dot" />
              {{ item.label }}
            </span>
          </div>
          <span class="flow-meta__count alr-mono">
            {{ diagram.participantMeta.length }} objects · {{ diagram.stepCount }} steps
          </span>
        </div>
      </div>
    </template>

    <MermaidDiagram
      v-if="diagram.code"
      :code="diagram.code"
      variant="treeview"
      @before-clear="cleanupListeners"
      @rendered="bindInteractions"
    />
    <div v-else class="seq-tree-empty alr-muted">
      No main-flow steps to display for this flow.
    </div>
  </ReviewSection>
</template>

<script setup>
  import { computed, onBeforeUnmount, watch } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { PARTICIPANT_KINDS } from '@/utils/alReview/constants'
  import { buildSequenceTreeViewMermaid } from '@/utils/alReview/mermaidBuilders'
  import MermaidDiagram from './MermaidDiagram.vue'
  import ReviewSection from './ReviewSection.vue'

  const SVG_NS = 'http://www.w3.org/2000/svg'

  const props = defineProps({
    flows: { type: Array, required: true },
    activeFlow: { type: Object, required: true },
    functions: { type: Object, required: true },
    selectedFnId: { type: String, default: null },
  })

  const emit = defineEmits(['select-flow', 'open-fn'])

  const tooltip = useFnTooltip()

  const diagram = computed(() => buildSequenceTreeViewMermaid(props.activeFlow, props.functions))

  const activeParticipantKinds = computed(() => {
    const present = new Set(diagram.value.participantMeta.map(p => p.kind))
    return Object.entries(PARTICIPANT_KINDS)
      .filter(([kind]) => present.has(kind))
      .map(([kind, meta]) => ({ kind, ...meta }))
  })

  let disposers = []
  let rowEls = []

  function cleanupListeners () {
    for (const dispose of disposers) dispose()
    disposers = []
    rowEls = []
    tooltip.hide()
  }

  function addListener (el, event, handler) {
    el.addEventListener(event, handler)
    disposers.push(() => el.removeEventListener(event, handler))
  }

  function syncActiveRow () {
    for (const { el, meta } of rowEls) {
      el.classList.toggle('is-active', Boolean(props.selectedFnId && meta.msg.fnId === props.selectedFnId))
    }
  }

  function bindInteractions (svgEl) {
    cleanupListeners()

    const vb = svgEl.viewBox?.baseVal
    let minX = vb ? vb.x : 0
    let minY = vb ? vb.y : 0
    let maxRight = vb ? vb.x + vb.width : 0
    let maxBottom = vb ? vb.y + vb.height : 0
    let boundsChanged = false

    const includeBox = (x, y, w, h, padX = 12, padY = 8) => {
      if (x - padX < minX) {
        minX = x - padX
        boundsChanged = true
      }
      if (y - padY < minY) {
        minY = y - padY
        boundsChanged = true
      }
      if (x + w + padX > maxRight) {
        maxRight = x + w + padX
        boundsChanged = true
      }
      if (y + h + padY > maxBottom) {
        maxBottom = y + h + padY
        boundsChanged = true
      }
    }

    // Replace Mermaid treeView's virtual `/` root row label with the active flow's tabLabel.
    const rootTextEl = svgEl.querySelector('g.tree-view > g:not([data-id]) text.treeView-node-label')
    if (rootTextEl) {
      rootTextEl.textContent = props.activeFlow?.tabLabel || 'Flow'
      rootTextEl.classList.add('alr-tv-root')
      try {
        const box = rootTextEl.getBBox()
        if (box.width > 0 && box.height > 0) {
          includeBox(box.x, box.y, box.width, box.height, 12, 8)
        }
      } catch {
        // Ignore if getBBox is unavailable in non-visual environments.
      }
    }

    const rowGroups = [...svgEl.querySelectorAll('g.tree-view > g[data-id]')]

    diagram.value.rowMeta.forEach((meta, idx) => {
      const groupEl = rowGroups[idx]
      if (!groupEl) return

      groupEl.classList.add('alr-tv-row', `alr-tone-${meta.tone}`)
      if (meta.isStd) groupEl.classList.add('is-std')
      if (meta.clickable) groupEl.classList.add('is-clickable')

      const labelEl = groupEl.querySelector('text.treeView-node-label')
      if (labelEl) {
        labelEl.style.fill = meta.isStd ? 'var(--text-secondary)' : 'var(--tone-strong)'
        labelEl.style.fontWeight = meta.isStd ? '500' : '600'
      }

      const descEl = groupEl.querySelector('text.treeView-node-description')
      if (descEl) {
        descEl.style.fontStyle = 'normal'
        descEl.style.fontSize = '12.5px'
        if (meta.toParticipant.muted) {
          descEl.style.fill = 'var(--text-muted)'
          descEl.style.fontWeight = '400'
        } else {
          descEl.style.fill = `var(--alr-${meta.toParticipant.tone}-strong)`
          descEl.style.fontWeight = '500'
        }
      }

      groupEl.querySelector('.alr-tv-bg')?.remove()
      try {
        const box = groupEl.getBBox()
        if (box.width > 0 && box.height > 0) {
          const rx = box.x - 10
          const ry = box.y - 4
          const rw = box.width + 20
          const rh = box.height + 8
          const rect = document.createElementNS(SVG_NS, 'rect')
          rect.setAttribute('class', 'alr-tv-bg')
          rect.setAttribute('x', String(rx))
          rect.setAttribute('y', String(ry))
          rect.setAttribute('width', String(rw))
          rect.setAttribute('height', String(rh))
          rect.setAttribute('rx', '7')
          rect.setAttribute('ry', '7')
          groupEl.insertBefore(rect, groupEl.firstChild)
          includeBox(rx, ry, rw, rh, 12, 8)
        }
      } catch {
        // Ignore if getBBox is unavailable in non-visual environments.
      }

      if (meta.fn) {
        const listeners = tooltip.listeners(meta.fn, meta.note)
        for (const [event, handler] of Object.entries(listeners)) {
          addListener(groupEl, event, handler)
        }
      } else if (meta.note) {
        const listeners = tooltip.noteListeners({ title: meta.label, text: meta.note })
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

      rowEls.push({ el: groupEl, meta })
    })

    if (boundsChanged && maxRight > minX && maxBottom > minY) {
      const nextW = Math.ceil(maxRight - minX)
      const nextH = Math.ceil(maxBottom - minY)
      svgEl.setAttribute('viewBox', `${Math.floor(minX)} ${Math.floor(minY)} ${nextW} ${nextH}`)
      svgEl.setAttribute('width', String(nextW))
      svgEl.setAttribute('height', String(nextH))
    }

    syncActiveRow()
  }

  watch(() => props.selectedFnId, syncActiveRow)

  onBeforeUnmount(() => {
    cleanupListeners()
  })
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

.flow-meta__right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.flow-col-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.flow-col-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--tone-strong);
  background-color: color-mix(in srgb, var(--tone) 12%, var(--bg-card));
  border: 1px solid color-mix(in srgb, var(--tone) 36%, transparent);
}

.flow-col-legend__item.is-muted {
  font-weight: 500;
  color: var(--text-muted);
  background-color: var(--bg-card);
  border-style: dashed;
  border-color: color-mix(in srgb, var(--tone) 45%, transparent);
}

.flow-meta__count {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.seq-tree-empty {
  padding: 20px 12px;
  text-align: center;
  font-size: 0.78rem;
}
</style>
