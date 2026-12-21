<!--
  Floating Step 4 preview (Input / Output) that follows the cursor.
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

        <div v-if="isClickableFn(fn)" class="fn-tooltip__hint alr-tone-sky">
          Click to open I/O &amp; Recursive Code Flow →
        </div>
        <div v-else class="fn-tooltip__hint alr-tone-slate">Standard / AL Built-in (hover only)</div>
      </template>

      <template v-else-if="note">
        <div class="fn-tooltip__head">
          <span class="fn-tooltip__name">{{ note.title }}</span>
        </div>
        <div class="fn-tooltip__note">{{ note.text }}</div>
      </template>

      <template v-else-if="scopeItem">
        <div class="fn-tooltip__head fn-tooltip__head--scope">
          <div class="fn-tooltip__scope-title">
            <span class="alr-chip" :class="`alr-tone-${scopeItem.tone}`">{{ scopeItem.categoryLabel }}</span>
            <span class="fn-tooltip__name alr-mono">{{ scopeItem.name }}</span>
          </div>
          <span
            v-if="scopeItem.status"
            class="fn-tooltip__status"
            :class="scopeStatusClass"
          >{{ scopeStatusLabel }}</span>
        </div>

        <!-- Table: Keys, Fields, DataType -->
        <template v-if="scopeItem.category === 'table'">
          <div v-if="visibleTableKeys.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Keys</div>
            <div
              v-for="(k, idx) in visibleTableKeys"
              :key="`${k.name}-${idx}`"
              class="fn-tooltip__row"
              :class="{ 'is-new-row': k.isNew }"
            >
              <span class="alr-mono" :class="k.isNew ? 'is-added' : 'is-input'">
                {{ k.isNew ? '+ ' : '' }}{{ k.name }}
              </span>
              <span class="fn-tooltip__type alr-mono">{{ k.fields }}</span>
            </div>
          </div>

          <div v-if="scopeItem.fields?.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Fields</div>
            <div
              v-for="(f, idx) in scopeItem.fields"
              :key="`${f.name}-${idx}`"
              class="fn-tooltip__row"
              :class="{ 'is-new-row': f.isNew }"
            >
              <span class="alr-mono" :class="f.isNew ? 'is-added' : 'is-input'">
                {{ f.isNew ? '+ ' : '' }}{{ f.name }}
              </span>
              <span class="fn-tooltip__type alr-mono">{{ f.dataType || f.meta || '' }}</span>
            </div>
          </div>

          <div v-if="!visibleTableKeys.length && !scopeItem.fields?.length" class="fn-tooltip__empty">—</div>
          <div v-if="scopeItem.summary" class="fn-tooltip__note mt-2">{{ scopeItem.summary }}</div>
        </template>

        <!-- Page: Fields, Actions, Triggers (only sections with changes) -->
        <template v-else-if="scopeItem.category === 'page'">
          <div v-if="visiblePageFields.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Fields</div>
            <div
              v-for="(f, idx) in visiblePageFields"
              :key="`${f.name}-${idx}`"
              class="fn-tooltip__row"
              :class="{ 'is-new-row': f.isNew }"
            >
              <span class="alr-mono" :class="f.isNew ? 'is-added' : 'is-input'">
                {{ f.isNew ? '+ ' : '' }}{{ f.name }}
              </span>
              <span class="fn-tooltip__type">{{ f.change || '' }}</span>
            </div>
          </div>

          <div v-if="visiblePageActions.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Actions</div>
            <div
              v-for="(a, idx) in visiblePageActions"
              :key="`${a.name}-${idx}`"
              class="fn-tooltip__row"
              :class="{ 'is-new-row': a.isNew }"
            >
              <span class="alr-mono" :class="a.isNew ? 'is-added' : 'is-input'">
                {{ a.isNew ? '+ ' : '' }}{{ a.name }}
              </span>
              <span class="fn-tooltip__type">{{ a.change || '' }}</span>
            </div>
          </div>

          <div v-if="visiblePageTriggers.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Triggers</div>
            <div
              v-for="(t, idx) in visiblePageTriggers"
              :key="`${t.name}-${idx}`"
              class="fn-tooltip__row"
              :class="{ 'is-new-row': t.isNew }"
            >
              <span class="alr-mono" :class="t.isNew ? 'is-added' : 'is-input'">
                {{ t.isNew ? '+ ' : '' }}{{ t.name }}
              </span>
              <span class="fn-tooltip__type">{{ t.change || '' }}</span>
            </div>
          </div>

          <div
            v-if="!visiblePageFields.length && !visiblePageActions.length && !visiblePageTriggers.length"
            class="fn-tooltip__empty"
          >—</div>
          <div v-if="scopeItem.summary" class="fn-tooltip__note mt-2">{{ scopeItem.summary }}</div>
        </template>

        <!-- Event: Event Name & Summary -->
        <template v-else-if="scopeItem.category === 'event'">
          <div v-for="(ev, idx) in normalizedEvents" :key="`${ev.name}-${idx}`" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Event</div>
            <div class="fn-tooltip__event-name alr-mono alr-tone-amber">{{ ev.name }}</div>
            <div v-if="ev.summary" class="fn-tooltip__note">{{ ev.summary }}</div>
          </div>
          <div v-if="!normalizedEvents.length" class="fn-tooltip__empty">—</div>
        </template>

        <!-- Codeunit: Summary -->
        <template v-else-if="scopeItem.category === 'codeunit'">
          <div class="fn-tooltip__group">
            <div class="fn-tooltip__label">Summary</div>
            <div class="fn-tooltip__note">{{ scopeItem.summary || '—' }}</div>
          </div>
          <ul v-if="scopeItem.details?.length" class="fn-tooltip__list">
            <li v-for="(detail, idx) in scopeItem.details" :key="idx">{{ detail }}</li>
          </ul>
        </template>

        <!-- Permission: Summary of Changes -->
        <template v-else-if="scopeItem.category === 'permission'">
          <div class="fn-tooltip__group">
            <div class="fn-tooltip__label">Changes Summary</div>
            <div class="fn-tooltip__note">{{ scopeItem.summary || '—' }}</div>
          </div>
          <div v-if="scopeItem.changes?.length" class="fn-tooltip__group">
            <div class="fn-tooltip__label">Permissions</div>
            <div v-for="(chg, idx) in scopeItem.changes" :key="idx" class="fn-tooltip__perm alr-mono">
              {{ chg }}
            </div>
          </div>
        </template>

        <div v-if="scopeItem.hasCodeChanges" class="fn-tooltip__hint alr-tone-sky">
          Click để xem code changes →
        </div>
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
  const scopeItem = computed(() => tooltipState.scopeItem)

  const visibleTableKeys = computed(() => {
    const item = scopeItem.value
    if (!item || item.category !== 'table' || !Array.isArray(item.keys)) return []
    const isAddedTable = ['added', 'new'].includes((item.status || '').toLowerCase())
    return item.keys.filter(k => {
      if (!k) return false
      if (k.isNew === false || k.changed === false) return false
      const isPk = /^pk\b|primary\s*key/i.test((k.name || '').trim())
      if (isPk && !isAddedTable && !k.isNew && !k.changed) return false
      return true
    })
  })

  const filterChanged = list => (
    Array.isArray(list)
      ? list.filter(entry => entry && entry.isNew !== false && entry.changed !== false)
      : []
  )
  const visiblePageFields = computed(() => (scopeItem.value?.category === 'page' ? filterChanged(scopeItem.value.fields) : []))
  const visiblePageActions = computed(() => (scopeItem.value?.category === 'page' ? filterChanged(scopeItem.value.actions) : []))
  const visiblePageTriggers = computed(() => (scopeItem.value?.category === 'page' ? filterChanged(scopeItem.value.triggers) : []))

  const normalizedEvents = computed(() => {
    const item = scopeItem.value
    if (!item || item.category !== 'event') return []
    if (Array.isArray(item.events) && item.events.length > 0) return item.events
    if (item.eventName) return [{ name: item.eventName, summary: item.summary || '' }]
    return []
  })

  const scopeStatusLabel = computed(() => {
    const raw = (scopeItem.value?.status || '').toLowerCase()
    if (raw === 'added' || raw === 'new') return 'Added'
    if (raw === 'deleted' || raw === 'removed') return 'Removed'
    if (raw === 'modified') return 'Modified'
    return scopeItem.value?.status || ''
  })

  const scopeStatusClass = computed(() => {
    const raw = (scopeItem.value?.status || '').toLowerCase()
    if (raw === 'added' || raw === 'new') return 'is-status-added'
    if (raw === 'deleted' || raw === 'removed') return 'is-status-removed'
    return 'is-status-modified'
  })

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
  max-width: 380px;
  min-width: 220px;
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

.fn-tooltip__head--scope {
  align-items: center;
}

.fn-tooltip__scope-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.fn-tooltip__status {
  flex-shrink: 0;
  font-size: 0.6rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 1px 6px;
  border-radius: 999px;
}

.is-status-added {
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 14%, transparent);
}

.is-status-modified {
  color: var(--alr-amber-strong);
  background-color: color-mix(in srgb, var(--alr-amber) 14%, transparent);
}

.is-status-removed {
  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 14%, transparent);
}

.is-added {
  font-weight: 600;
  color: var(--alr-emerald-strong);
}

.is-new-row {
  padding: 2px 6px;
  border-radius: 4px;
  background-color: color-mix(in srgb, var(--alr-emerald) 10%, transparent);
}

.fn-tooltip__empty {
  font-size: 0.68rem;
  color: var(--text-muted);
}

.fn-tooltip__event-name {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--tone-strong);
  overflow-wrap: anywhere;
  margin-bottom: 2px;
}

.fn-tooltip__list {
  margin: 0;
  padding-left: 16px;
  font-size: 0.7rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.fn-tooltip__perm {
  font-size: 0.66rem;
  line-height: 1.45;
  color: var(--alr-emerald-strong);
  overflow-wrap: anywhere;
}
</style>
