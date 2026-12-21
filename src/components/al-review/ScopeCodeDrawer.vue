<!--
  Slide-over drawer displaying related AL code changes (unified diff or snippet)
  for a clicked object node in Step 2 (Scope Mindmap).
-->
<template>
  <Teleport to="body">
    <Transition name="alr-fade">
      <div v-if="item" class="scope-drawer-backdrop" @click="emit('close')" />
    </Transition>

    <Transition name="alr-slide">
      <aside
        v-if="item"
        :aria-label="`Code changes: ${item.name}`"
        aria-modal="true"
        class="scope-drawer alr-scope"
        role="dialog"
      >
        <header class="scope-drawer__header">
          <div class="scope-drawer__heading">
            <div class="scope-drawer__meta">
              <span class="alr-chip" :class="`alr-tone-${item.tone}`">{{ item.categoryLabel }}</span>
              <span
                v-if="statusLabel"
                class="scope-drawer__status"
                :class="`is-${statusKey}`"
              >{{ statusLabel }}</span>
              <span v-if="item.file" class="scope-drawer__file alr-mono" :title="item.file">{{ item.file }}</span>
            </div>
            <h3 class="scope-drawer__title alr-mono">{{ item.name }}</h3>
          </div>
          <v-btn
            aria-label="Close code changes (Esc)"
            icon="mdi-close"
            size="small"
            variant="outlined"
            @click="emit('close')"
          />
        </header>

        <div ref="body" class="scope-drawer__body">
          <div v-if="item.summary" class="scope-drawer__summary">{{ item.summary }}</div>

          <template v-if="blocks.length">
            <section v-for="(block, bIdx) in blocks" :key="bIdx" class="diff-block">
              <div class="diff-block__head">
                <span class="diff-block__file alr-mono" :title="block.file || 'Code Changes'">
                  {{ block.file || 'Code Changes' }}
                </span>
                <div class="diff-block__actions">
                  <span v-if="block.added > 0" class="diff-stat is-added alr-mono">+{{ block.added }}</span>
                  <span v-if="block.removed > 0" class="diff-stat is-removed alr-mono">-{{ block.removed }}</span>
                  <v-btn
                    prepend-icon="mdi-content-copy"
                    size="x-small"
                    variant="outlined"
                    @click="copy(block.raw)"
                  >
                    Copy
                  </v-btn>
                </div>
              </div>

              <div class="alr-code diff-code" role="region" :aria-label="block.file || 'Code diff'">
                <div
                  v-for="(line, lIdx) in block.lines"
                  :key="lIdx"
                  class="diff-line"
                  :class="`is-${line.kind}`"
                >
                  <span aria-hidden="true" class="diff-line__sign">{{ line.sign }}</span>
                  <!-- highlightCode escapes HTML before wrapping tokens in spans. -->
                  <!-- eslint-disable-next-line vue/no-v-html -->
                  <span class="diff-line__content" v-html="line.html" />
                </div>
              </div>
            </section>
          </template>

          <div v-else class="scope-drawer__empty alr-muted">
            Chưa có code changes cho object này.
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
  import { useEventListener } from '@vueuse/core'
  import { computed, nextTick, ref, watch } from 'vue'
  import { useClipboardCopy } from '@/composables/useClipboard'
  import { notify } from '@/composables/useToast'
  import { highlightCode } from '@/utils/alHighlighter'
  import { resolveScopeStatus, SCOPE_STATUS_META } from '@/utils/alReview/constants'

  const props = defineProps({
    item: { type: Object, default: null },
  })

  const emit = defineEmits(['close'])

  const { copyToClipboard } = useClipboardCopy()
  const body = ref(null)

  const statusKey = computed(() => props.item?.statusKey || resolveScopeStatus(props.item?.status))
  const statusLabel = computed(() => props.item?.statusLabel || SCOPE_STATUS_META[statusKey.value]?.label || '')

  function parseDiffBlock (file, rawCode) {
    const raw = String(rawCode || '').replace(/\r\n/g, '\n').trimEnd()
    if (!raw) return null

    const rawLines = raw.split('\n')
    const hasDiffMarkers = rawLines.some(l =>
      l.startsWith('@@') || l.startsWith('+++ ') || l.startsWith('--- ') || l.startsWith('+') || l.startsWith('-'),
    )

    let added = 0
    let removed = 0

    const lines = rawLines.map(line => {
      if (hasDiffMarkers) {
        if (line.startsWith('@@') || line.startsWith('+++ ') || line.startsWith('--- ')) {
          return { kind: 'meta', sign: '', html: escapePlain(line) }
        }
        if (line.startsWith('+')) {
          added += 1
          const text = line.slice(1)
          return { kind: 'add', sign: '+', html: text ? highlightCode(text, 'al') : ' ' }
        }
        if (line.startsWith('-')) {
          removed += 1
          const text = line.slice(1)
          return { kind: 'del', sign: '-', html: text ? highlightCode(text, 'al') : ' ' }
        }
        const text = line.startsWith(' ') ? line.slice(1) : line
        return { kind: 'ctx', sign: ' ', html: text ? highlightCode(text, 'al') : ' ' }
      }
      return { kind: 'ctx', sign: '', html: line ? highlightCode(line, 'al') : ' ' }
    })

    return { file: file || '', raw, added, removed, lines }
  }

  function escapePlain (text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  }

  const blocks = computed(() => {
    const item = props.item
    if (!item) return []

    if (Array.isArray(item.files) && item.files.length > 0) {
      return item.files
        .map(entry => parseDiffBlock(entry?.file, entry?.codeChanges || entry?.diff || entry?.alCode))
        .filter(Boolean)
    }

    const single = item.codeChanges || item.diff || item.alCode
    const parsed = single ? parseDiffBlock(item.file, single) : null
    return parsed ? [parsed] : []
  })

  async function copy (text) {
    const result = await copyToClipboard(text)
    notify({ text: result.message, type: result.success ? 'success' : 'error' })
  }

  watch(() => props.item, async () => {
    await nextTick()
    if (body.value) body.value.scrollTop = 0
  })

  useEventListener(document, 'keydown', event => {
    if (event.key === 'Escape' && props.item) emit('close')
  })
</script>

<style scoped>
.scope-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background-color: rgba(2, 6, 23, 0.5);
  backdrop-filter: blur(1px);
}

.scope-drawer {
  position: fixed;
  top: 0;
  right: 0;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  border-left: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
}

@media (min-width: 640px) {
  .scope-drawer { width: 560px; }
}

@media (min-width: 1024px) {
  .scope-drawer { width: 680px; }
}

.scope-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
}

.scope-drawer__heading {
  min-width: 0;
}

.scope-drawer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.scope-drawer__status {
  font-size: 0.63rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 1px 7px;
  border-radius: 999px;
}

.scope-drawer__status.is-added {
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 14%, transparent);
}

.scope-drawer__status.is-modified {
  color: var(--alr-amber-strong);
  background-color: color-mix(in srgb, var(--alr-amber) 14%, transparent);
}

.scope-drawer__status.is-deleted {
  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 14%, transparent);
}

.scope-drawer__file {
  font-size: 0.68rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scope-drawer__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scope-drawer__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  overflow-y: auto;
}

.scope-drawer__summary {
  padding: 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.diff-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.diff-block__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.diff-block__file {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-secondary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diff-block__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.diff-stat {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 6px;
}

.diff-stat.is-added {
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 14%, transparent);
}

.diff-stat.is-removed {
  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 14%, transparent);
}

.diff-code {
  padding: 8px 0;
  line-height: 1.6;
}

.diff-line {
  display: flex;
  align-items: baseline;
  padding: 0 12px;
  white-space: pre;
  min-width: max-content;
}

.diff-line__sign {
  display: inline-block;
  width: 14px;
  flex-shrink: 0;
  user-select: none;
  color: var(--text-muted);
}

.diff-line__content {
  flex: 1;
}

.diff-line.is-add {
  background-color: rgba(16, 185, 129, 0.14);
}

.diff-line.is-add .diff-line__sign {
  color: var(--alr-emerald-strong);
  font-weight: 700;
}

.diff-line.is-del {
  background-color: rgba(244, 63, 94, 0.14);
}

.diff-line.is-del .diff-line__sign {
  color: var(--alr-rose-strong);
  font-weight: 700;
}

.diff-line.is-meta {
  padding-top: 2px;
  padding-bottom: 2px;
  font-size: 0.66rem;
  color: var(--alr-sky-strong);
  background-color: rgba(14, 165, 233, 0.1);
}

.scope-drawer__empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 0.78rem;
  border-radius: 10px;
  border: 1px dashed var(--border-color);
}

/* Transitions */
.alr-fade-enter-active,
.alr-fade-leave-active {
  transition: opacity 0.2s ease;
}

.alr-fade-enter-from,
.alr-fade-leave-to {
  opacity: 0;
}

.alr-slide-enter-active,
.alr-slide-leave-active {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
}

.alr-slide-enter-from,
.alr-slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
