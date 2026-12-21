<!--
  Full-size detail workspace modal for the selected function:
  shows Code Flow Diagram (left) alongside Input/Output Contract (top-right) and AL Code (bottom-right) simultaneously.
  The breadcrumb shows the drill-down call path.
-->
<template>
  <Teleport to="body">
    <Transition name="alr-fade">
      <div v-if="fn" class="drawer-backdrop" @click="emit('close')" />
    </Transition>

    <Transition name="alr-zoom">
      <aside
        v-if="fn"
        :aria-label="`Inspector: ${fn.name}`"
        aria-modal="true"
        class="drawer alr-scope"
        role="dialog"
      >
        <nav aria-label="Call path" class="drawer__breadcrumb">
          <div class="drawer__crumbs">
            <v-btn
              v-if="stack.length > 1"
              prepend-icon="mdi-arrow-left"
              size="x-small"
              variant="outlined"
              @click="emit('back')"
            >
              Back
            </v-btn>
            <span v-else class="drawer__path-label">Call path:</span>

            <template v-for="(id, i) in stack" :key="id">
              <span v-if="i > 0" class="alr-muted">/</span>
              <button
                :aria-current="i === stack.length - 1 ? 'page' : undefined"
                class="drawer__crumb alr-mono"
                :class="{ 'is-current': i === stack.length - 1 }"
                type="button"
                @click="emit('navigate', id)"
              >
                {{ functions[id]?.name || id }}
              </button>
            </template>
          </div>
          <v-btn
            aria-label="Close inspector (Esc)"
            class="drawer__close"
            icon="mdi-close"
            size="small"
            variant="outlined"
            @click="emit('close')"
          />
        </nav>

        <div ref="workspace" class="drawer__workspace">
          <!-- Left pane: full-height Code Flow Diagram -->
          <section ref="diagramPane" class="drawer__pane drawer__pane--diagram">
            <div class="drawer__step-head">
              <span class="alr-step-badge alr-tone-rose">5</span>
              <h4>Code Flow (TD · click custom child functions to drill down)</h4>
            </div>
            <div class="drawer__cfg">
              <div class="drawer__cfg-inner">
                <CodeFlowNodes :functions="functions" :nodes="fn.cfg || []" @open="id => emit('navigate', id)" />
              </div>
            </div>
          </section>

          <!-- Right column: Input/Output (top) + AL Code (bottom) -->
          <div ref="detailsPane" class="drawer__pane drawer__pane--details">
            <section class="drawer__card">
              <div class="drawer__step-head">
                <span class="alr-step-badge alr-tone-amber">4</span>
                <h4>Input / Output Contract</h4>
              </div>
              <IoContract :fn="fn" />
            </section>

            <section class="drawer__card drawer__card--code">
              <AlCodeBlock :code="fn.alCode || ''" />
            </section>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
  import { useEventListener } from '@vueuse/core'
  import { computed, nextTick, ref, watch } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import AlCodeBlock from './AlCodeBlock.vue'
  import CodeFlowNodes from './CodeFlowNodes.vue'
  import IoContract from './IoContract.vue'

  const props = defineProps({
    /** Call path of function ids; the last one is displayed. Empty = closed. */
    stack: { type: Array, required: true },
    functions: { type: Object, required: true },
  })

  const emit = defineEmits(['close', 'back', 'navigate'])

  const tooltip = useFnTooltip()
  const workspace = ref(null)
  const diagramPane = ref(null)
  const detailsPane = ref(null)

  const fn = computed(() => {
    const id = props.stack.at(-1)
    return id ? props.functions[id] || null : null
  })

  // New function opened: hide stale hover preview and scroll panes back to top.
  watch(fn, async () => {
    tooltip.hide()
    await nextTick()
    if (workspace.value) workspace.value.scrollTop = 0
    if (diagramPane.value) diagramPane.value.scrollTop = 0
    if (detailsPane.value) detailsPane.value.scrollTop = 0
  })

  useEventListener(document, 'keydown', event => {
    if (event.key === 'Escape' && fn.value) emit('close')
  })
</script>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background-color: rgba(2, 6, 23, 0.58);
  backdrop-filter: blur(2px);
}

.drawer {
  position: fixed;
  inset: 0;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  margin: 0 auto;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  overflow: hidden;
}

@media (min-width: 768px) {
  .drawer {
    inset: 16px;
    max-width: 1480px;
    border-radius: 16px;
    border: 1px solid var(--border-color);
    box-shadow: var(--shadow-md);
  }
}

.drawer__breadcrumb {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px 10px 20px;
  font-size: 0.7rem;
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.drawer__crumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
}

.drawer__close {
  flex-shrink: 0;
}

.drawer__path-label {
  margin-right: 4px;
  font-size: 0.63rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.drawer__crumb {
  padding: 2px 6px;
  border: 0;
  border-radius: 4px;
  font-size: 0.7rem;
  color: var(--text-muted);
  background: none;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.drawer__crumb:hover {
  color: var(--text-primary);
  background-color: var(--bg-hover);
}

.drawer__crumb.is-current {
  font-weight: 600;
  color: var(--alr-sky-strong);
  background-color: color-mix(in srgb, var(--alr-sky) 15%, transparent);
}

.drawer__workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  padding: 16px 20px 20px;
  overflow-y: auto;
}

@media (min-width: 1024px) {
  .drawer__workspace {
    grid-template-columns: minmax(380px, 44%) minmax(0, 56%);
    overflow: hidden;
  }
}

.drawer__pane {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.drawer__pane--diagram {
  padding: 14px;
  border-radius: 12px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
}

@media (min-width: 1024px) {
  .drawer__pane--diagram,
  .drawer__pane--details {
    overflow-y: auto;
  }
}

.drawer__pane--details {
  gap: 14px;
}

.drawer__card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 12px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
}

.drawer__card--code {
  flex: 1 0 auto;
}

.drawer__step-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.drawer__step-head .alr-step-badge {
  min-width: 20px;
  height: 20px;
}

.drawer__step-head h4 {
  margin: 0;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-secondary);
}

.drawer__cfg {
  flex: 1;
  padding: 14px;
  overflow: auto;
  border-radius: 10px;
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
}

.drawer__cfg-inner {
  min-width: 300px;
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

.alr-zoom-enter-active,
.alr-zoom-leave-active {
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
}

.alr-zoom-enter-from,
.alr-zoom-leave-to {
  transform: scale(0.97) translateY(8px);
  opacity: 0;
}
</style>
