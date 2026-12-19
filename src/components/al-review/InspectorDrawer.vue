<!--
  Slide-over inspector for the selected function:
  Step 4 (I/O contract) on top, Step 5 (recursive code flow + AL code) below.
  The breadcrumb shows the drill-down call path.
-->
<template>
  <Teleport to="body">
    <Transition name="alr-fade">
      <div v-if="fn" class="drawer-backdrop" @click="emit('close')" />
    </Transition>

    <Transition name="alr-slide">
      <aside
        v-if="fn"
        :aria-label="`Inspector: ${fn.name}`"
        aria-modal="true"
        class="drawer alr-scope"
        role="dialog"
      >
        <header class="drawer__header">
          <div class="drawer__heading">
            <div class="drawer__meta">
              <span class="alr-chip drawer__badge" :class="`alr-tone-${kindTone(fn.kind)}`">{{ fn.badge }}</span>
              <span class="drawer__object alr-mono">{{ fn.object }}</span>
            </div>
            <h3 class="drawer__title alr-mono">{{ fn.name }}</h3>
          </div>
          <v-btn
            aria-label="Close inspector (Esc)"
            icon="mdi-close"
            size="small"
            variant="outlined"
            @click="emit('close')"
          />
        </header>

        <nav aria-label="Call path" class="drawer__breadcrumb">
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
        </nav>

        <div ref="body" class="drawer__body">
          <div class="drawer__summary">{{ fn.summary || '' }}</div>

          <section class="drawer__step">
            <div class="drawer__step-head">
              <span class="alr-step-badge alr-tone-amber">4</span>
              <h4>Input / Output Contract</h4>
            </div>
            <IoContract :fn="fn" />
          </section>

          <section class="drawer__step is-divided">
            <div class="drawer__step-head">
              <span class="alr-step-badge alr-tone-rose">5</span>
              <h4>Code Flow (TD · click custom child functions to drill down)</h4>
            </div>
            <div class="drawer__cfg">
              <div class="drawer__cfg-inner">
                <CodeFlowNodes :functions="functions" :nodes="fn.cfg || []" @open="id => emit('navigate', id)" />
              </div>
            </div>
            <AlCodeBlock :code="fn.alCode || ''" />
          </section>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
  import { useEventListener } from '@vueuse/core'
  import { computed, nextTick, ref, watch } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { kindTone } from '@/utils/alReview/constants'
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
  const body = ref(null)

  const fn = computed(() => {
    const id = props.stack.at(-1)
    return id ? props.functions[id] || null : null
  })

  // New function opened: hide stale hover preview and scroll back to the top.
  watch(fn, async () => {
    tooltip.hide()
    await nextTick()
    if (body.value) body.value.scrollTop = 0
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
  background-color: rgba(2, 6, 23, 0.5);
  backdrop-filter: blur(1px);
}

.drawer {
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
  .drawer { width: 540px; }
}

@media (min-width: 1024px) {
  .drawer { width: 620px; }
}

.drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
}

.drawer__heading {
  min-width: 0;
}

.drawer__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.drawer__badge {
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.drawer__object,
.drawer__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer__object {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.drawer__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.drawer__breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  overflow-x: auto;
  white-space: nowrap;
  font-size: 0.7rem;
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-color);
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

.drawer__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  overflow-y: auto;
}

.drawer__summary {
  padding: 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.drawer__step {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.drawer__step.is-divided {
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.drawer__step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.drawer__step-head .alr-step-badge {
  min-width: 20px;
  height: 20px;
}

.drawer__step-head h4 {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-secondary);
}

.drawer__cfg {
  padding: 16px;
  overflow-x: auto;
  border-radius: 12px;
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
