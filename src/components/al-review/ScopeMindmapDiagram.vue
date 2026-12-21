<!-- Step 2 · Scope Mindmap showing only touched AL object names grouped by category. -->
<template>
  <ReviewSection
    :badge="data.diagramType || 'Mindmap'"
    :collapsed="collapsed"
    collapsible
    step="2"
    title="Scope"
    tone="emerald"
  >
    <template #subheader>
      <div class="scope-summary">
        <div class="scope-summary__chips">
          <span
            v-for="cat in diagram.categoryCounts"
            :key="cat.type"
            class="scope-chip"
            :class="cat.count === 0 ? 'is-empty' : 'is-active'"
          >
            <span>{{ cat.label }}</span>
            <strong class="alr-mono">{{ cat.count }}</strong>
          </span>
        </div>

        <div class="scope-summary__right">
          <div class="scope-status-legend">
            <span
              v-for="(meta, key) in SCOPE_STATUS_META"
              :key="key"
              class="scope-status-legend__item"
              :class="`alr-tone-${meta.tone}`"
            >
              <span class="alr-dot" />
              {{ meta.label }}
            </span>
          </div>
          <span class="scope-summary__total alr-mono">{{ diagram.totalObjects }} objects</span>
        </div>
      </div>
    </template>

    <MermaidDiagram
      :code="diagram.code"
      variant="mindmap"
      @before-clear="cleanupListeners"
      @rendered="bindInteractions"
    />
  </ReviewSection>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { SCOPE_STATUS_META } from '@/utils/alReview/constants'
  import { buildScopeMindmapMermaid, findMindmapNodeElements } from '@/utils/alReview/mermaidBuilders'
  import MermaidDiagram from './MermaidDiagram.vue'
  import ReviewSection from './ReviewSection.vue'

  const props = defineProps({
    data: { type: Object, required: true },
    collapsed: { type: Boolean, default: false },
  })

  const emit = defineEmits(['open-item'])

  const tooltip = useFnTooltip()

  const diagram = computed(() => buildScopeMindmapMermaid(props.data))

  let disposers = []

  function hasCodeChanges (item) {
    if (!item) return false
    if (item.codeChanges || item.diff || item.alCode) return true
    return Array.isArray(item.files) && item.files.some(f => f?.codeChanges || f?.diff || f?.alCode)
  }

  function cleanupListeners () {
    for (const dispose of disposers) dispose()
    disposers = []
    tooltip.hide()
  }

  function bindInteractions (svgEl) {
    cleanupListeners()
    const matches = findMindmapNodeElements(svgEl, diagram.value.nodeMeta)
    for (const { el, meta } of matches) {
      const clickable = hasCodeChanges(meta.item)
      const enrichedItem = {
        category: meta.category,
        categoryLabel: meta.categoryLabel,
        tone: meta.tone,
        statusKey: meta.statusKey,
        statusLabel: SCOPE_STATUS_META[meta.statusKey]?.label || '',
        statusTone: meta.statusTone,
        hasCodeChanges: clickable,
        ...meta.item,
      }

      el.classList.add('alr-node-hoverable')
      const listeners = tooltip.scopeListeners(enrichedItem)
      for (const [event, handler] of Object.entries(listeners)) {
        el.addEventListener(event, handler)
        disposers.push(() => el.removeEventListener(event, handler))
      }

      if (clickable) {
        el.classList.add('alr-node-clickable')
        const onClick = () => {
          tooltip.hide()
          emit('open-item', enrichedItem)
        }
        el.addEventListener('click', onClick)
        disposers.push(() => el.removeEventListener('click', onClick))
      }
    }
  }
</script>

<style scoped>
.scope-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  font-size: 0.72rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-color);
}

.scope-summary__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.scope-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 500;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
  color: var(--text-secondary);
}

.scope-chip.is-active {
  color: var(--text-primary);
  background-color: var(--bg-card);
  border-color: var(--border-hover);
}

.scope-chip.is-empty {
  opacity: 0.5;
}

.scope-summary__right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.scope-status-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.scope-status-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--tone-strong);
  background-color: color-mix(in srgb, var(--tone) 12%, var(--bg-card));
  border: 1px solid color-mix(in srgb, var(--tone) 38%, transparent);
}

.scope-summary__total {
  font-size: 0.7rem;
  color: var(--text-muted);
}
</style>
