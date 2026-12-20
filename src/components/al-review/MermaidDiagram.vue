<!--
  Shared Mermaid renderer for AL Review diagrams.
  - Lazy-loads Mermaid through `utils/alReview/mermaidRenderer.js`.
  - Automatically re-renders when `html.dark-mode` toggles.
  - Emits `rendered(svgEl)` so parent components can attach hover tooltips
    and click handlers safely with `securityLevel: 'strict'`.
-->
<template>
  <div class="mermaid-wrap" :class="{ 'is-loading': loading }">
    <div v-if="error" class="mermaid-error" role="alert">
      <div class="mermaid-error__title">Unable to render Mermaid diagram</div>
      <div class="mermaid-error__msg alr-mono">{{ error }}</div>
      <pre class="mermaid-error__src alr-mono">{{ code }}</pre>
    </div>

    <div
      v-show="!error"
      ref="container"
      class="mermaid-host"
      :class="{ 'is-sequence': variant === 'sequence', 'is-fit': fit }"
      :style="minWidth ? { '--mermaid-min-width': minWidth } : undefined"
    />

    <div v-if="loading && !hasSvg && !error" class="mermaid-loading alr-muted">
      Rendering diagram...
    </div>
  </div>
</template>

<script setup>
  import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
  import { renderMermaid, useIsDarkMode } from '@/utils/alReview/mermaidRenderer'

  const props = defineProps({
    code: { type: String, default: '' },
    variant: { type: String, default: 'flowchart' },
    minWidth: { type: String, default: '' },
    fit: { type: Boolean, default: false },
  })

  const emit = defineEmits(['rendered', 'before-clear'])

  const isDark = useIsDarkMode()
  const container = ref(null)
  const loading = ref(false)
  const error = ref('')
  const hasSvg = ref(false)

  let renderToken = 0

  async function render () {
    const token = ++renderToken
    const src = (props.code || '').trim()

    emit('before-clear')

    if (!src) {
      error.value = ''
      hasSvg.value = false
      if (container.value) container.value.innerHTML = ''
      return
    }

    loading.value = true
    error.value = ''

    try {
      const svg = await renderMermaid(src, isDark.value)
      if (token !== renderToken || !container.value) return
      container.value.innerHTML = svg
      hasSvg.value = true
      await nextTick()
      if (token !== renderToken || !container.value) return
      const svgEl = container.value.querySelector('svg')
      if (svgEl) emit('rendered', svgEl)
    } catch (err) {
      if (token !== renderToken) return
      error.value = err?.message || String(err)
      hasSvg.value = false
      if (container.value) container.value.innerHTML = ''
    } finally {
      if (token === renderToken) loading.value = false
    }
  }

  watch([() => props.code, isDark], render, { immediate: true })

  onBeforeUnmount(() => {
    renderToken += 1
    emit('before-clear')
  })
</script>

<style scoped>
.mermaid-wrap {
  position: relative;
  overflow-x: auto;
  overflow-y: hidden;
  width: 100%;
}

.mermaid-host {
  display: flex;
  justify-content: center;
  min-width: var(--mermaid-min-width, auto);
  padding: 4px 0;
}

.mermaid-host :deep(svg) {
  display: block;
  height: auto;
  max-width: 100%;
  font-family: Roboto, ui-sans-serif, system-ui, -apple-system, sans-serif;
}

.mermaid-host.is-fit :deep(svg) {
  width: 100%;
  max-width: 100%;
}

.mermaid-host.is-sequence :deep(svg) {
  width: auto;
  max-width: none;
  margin: 0 auto;
}

/* Keep foreignObject text crisp and never clipped mid-letter */
.mermaid-host :deep(.nodeLabel),
.mermaid-host :deep(.edgeLabel) {
  line-height: 1.35;
}

.mermaid-host :deep(.edgeLabel p) {
  margin: 0;
}

.mermaid-host :deep(.alr-node-clickable) {
  cursor: pointer;
  transition: filter 0.14s ease, opacity 0.14s ease;
}

.mermaid-host :deep(.alr-node-clickable:hover) {
  filter: brightness(1.06) drop-shadow(0 4px 10px rgba(14, 165, 233, 0.35));
}

.mermaid-host :deep(.alr-node-hoverable) {
  cursor: help;
  transition: filter 0.14s ease;
}

.mermaid-host :deep(.alr-node-hoverable:hover) {
  filter: drop-shadow(0 4px 10px rgba(14, 165, 233, 0.28));
}

.mermaid-host :deep(.alr-seq-msg) {
  cursor: pointer;
  transition: opacity 0.14s ease;
}

.mermaid-host :deep(.alr-seq-msg:hover) {
  opacity: 0.78;
}

.mermaid-host :deep(.alr-seq-msg.is-std) {
  cursor: help;
}

.mermaid-host :deep(.alr-seq-msg.is-active text.messageText) {
  font-weight: 700 !important;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.mermaid-host :deep(.alr-seq-msg.is-active line.messageLine0),
.mermaid-host :deep(.alr-seq-msg.is-active line.messageLine1),
.mermaid-host :deep(.alr-seq-msg.is-active path.messageLine0),
.mermaid-host :deep(.alr-seq-msg.is-active path.messageLine1) {
  stroke-width: 2.6px !important;
}

.mermaid-host :deep(.alr-seq-actor) {
  cursor: help;
}

.mermaid-loading {
  padding: 28px 16px;
  font-size: 0.78rem;
  text-align: center;
}

.mermaid-error {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--alr-rose);
  background-color: color-mix(in srgb, var(--alr-rose) 10%, transparent);
}

.mermaid-error__title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--alr-rose-strong);
  margin-bottom: 4px;
}

.mermaid-error__msg {
  font-size: 0.72rem;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.mermaid-error__src {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 0.68rem;
  overflow-x: auto;
  color: var(--text-primary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}
</style>
