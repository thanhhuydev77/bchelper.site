<!--
  Shared Mermaid renderer for AL Review diagrams.
  - Lazy-loads Mermaid through `utils/alReview/mermaidRenderer.js`.
  - Automatically re-renders when `html.dark-mode` toggles.
  - Emits `rendered(svgEl)` so parent components can attach hover tooltips
    and click handlers safely with `securityLevel: 'strict'`.
-->
<template>
  <div class="mermaid-shell">
    <div
      v-if="hasSvg && !error"
      aria-label="Diagram zoom controls"
      class="mermaid-zoom"
      role="group"
    >
      <button
        aria-label="Zoom out"
        class="mermaid-zoom__btn"
        :disabled="zoom <= MIN_ZOOM"
        title="Zoom out"
        type="button"
        @click="zoomBy(-ZOOM_STEP)"
      >
        <v-icon size="14">mdi-minus</v-icon>
      </button>
      <button
        aria-label="Reset zoom to 100%"
        class="mermaid-zoom__btn mermaid-zoom__value alr-mono"
        title="Reset zoom (100%)"
        type="button"
        @click="resetZoom"
      >
        {{ Math.round(zoom * 100) }}%
      </button>
      <button
        aria-label="Zoom in"
        class="mermaid-zoom__btn"
        :disabled="zoom >= MAX_ZOOM"
        title="Zoom in (Ctrl/Cmd + scroll)"
        type="button"
        @click="zoomBy(ZOOM_STEP)"
      >
        <v-icon size="14">mdi-plus</v-icon>
      </button>
    </div>

    <div
      ref="viewport"
      class="mermaid-wrap"
      :class="{ 'is-loading': loading, 'is-panning': isPanning, 'is-pannable': isPannable }"
      @click.capture="onCaptureClick"
      @pointercancel="onPointerUp"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @wheel="onWheel"
    >
      <div v-if="error" class="mermaid-error" role="alert">
        <div class="mermaid-error__title">Unable to render Mermaid diagram</div>
        <div class="mermaid-error__msg alr-mono">{{ error }}</div>
        <pre class="mermaid-error__src alr-mono">{{ code }}</pre>
      </div>

      <div
        v-show="!error"
        ref="container"
        class="mermaid-host"
        :class="{
          'is-sequence': variant === 'sequence',
          'is-treeview': variant === 'treeview',
          'is-mindmap': variant === 'mindmap',
          'is-fit': fit,
        }"
        :style="minWidth ? { '--mermaid-min-width': minWidth } : undefined"
      />

      <div v-if="loading && !hasSvg && !error" class="mermaid-loading alr-muted">
        Rendering diagram...
      </div>
    </div>
  </div>
</template>

<script setup>
  import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
  import { renderMermaid, useIsDarkMode } from '@/utils/alReview/mermaidRenderer'

  const MIN_ZOOM = 0.5
  const MAX_ZOOM = 2.5
  const ZOOM_STEP = 0.2
  const WHEEL_STEP = 0.15
  const DRAG_THRESHOLD = 4

  const props = defineProps({
    code: { type: String, default: '' },
    variant: { type: String, default: 'flowchart' },
    minWidth: { type: String, default: '' },
    fit: { type: Boolean, default: false },
  })

  const emit = defineEmits(['rendered', 'before-clear'])

  const isDark = useIsDarkMode()
  const viewport = ref(null)
  const container = ref(null)
  const loading = ref(false)
  const error = ref('')
  const hasSvg = ref(false)
  const zoom = ref(1)
  const isPanning = ref(false)
  const isPannable = ref(false)

  let renderToken = 0
  let baseSize = { width: 0, height: 0 }
  let dragState = null
  let suppressNextClick = false

  function clampZoom (value) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100))
  }

  function getSvgEl () {
    return container.value?.querySelector('svg') || null
  }

  function updatePannable () {
    const vp = viewport.value
    isPannable.value = Boolean(
      vp && (vp.scrollWidth > vp.clientWidth + 1 || vp.scrollHeight > vp.clientHeight + 1),
    )
  }

  function measureBaseSize (svgEl) {
    if (!svgEl) return
    const rect = svgEl.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      baseSize = { width: rect.width, height: rect.height }
      return
    }
    const vb = svgEl.viewBox?.baseVal
    if (vb && vb.width > 0 && vb.height > 0) {
      baseSize = { width: vb.width, height: vb.height }
    }
  }

  function applyZoom () {
    const svgEl = getSvgEl()
    if (!svgEl) return

    if (zoom.value === 1) {
      svgEl.style.width = ''
      svgEl.style.height = ''
      svgEl.style.maxWidth = ''
      measureBaseSize(svgEl)
    } else {
      if (baseSize.width <= 0 || baseSize.height <= 0) {
        measureBaseSize(svgEl)
      }
      if (baseSize.width > 0 && baseSize.height > 0) {
        svgEl.style.width = `${Math.round(baseSize.width * zoom.value)}px`
        svgEl.style.height = `${Math.round(baseSize.height * zoom.value)}px`
        svgEl.style.maxWidth = 'none'
      }
    }
    nextTick(updatePannable)
  }

  function setZoom (next) {
    const target = clampZoom(next)
    if (target === zoom.value) return
    // Capture unscaled natural dimensions before leaving 100% (handles diagrams rendered while collapsed).
    if (zoom.value === 1) measureBaseSize(getSvgEl())
    zoom.value = target
    applyZoom()
  }

  function zoomBy (delta) {
    setZoom(zoom.value + delta)
  }

  function resetZoom () {
    setZoom(1)
  }

  function onWheel (event) {
    if (!(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    zoomBy(event.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP)
  }

  function onPointerDown (event) {
    if (event.button !== 0 || !isPannable.value) return
    const vp = viewport.value
    if (!vp) return
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: vp.scrollLeft,
      scrollTop: vp.scrollTop,
      moved: false,
    }
  }

  function onPointerMove (event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return
    const dx = event.clientX - dragState.startX
    const dy = event.clientY - dragState.startY
    if (!dragState.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return

    const vp = viewport.value
    if (!vp) return
    if (!dragState.moved) {
      dragState.moved = true
      isPanning.value = true
      try {
        vp.setPointerCapture(event.pointerId)
      } catch {
        // Ignore if pointer capture is unavailable.
      }
    }
    vp.scrollLeft = dragState.scrollLeft - dx
    vp.scrollTop = dragState.scrollTop - dy
  }

  function onPointerUp (event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return
    if (dragState.moved) {
      suppressNextClick = true
      try {
        viewport.value?.releasePointerCapture(event.pointerId)
      } catch {
        // Ignore if not captured.
      }
    }
    dragState = null
    isPanning.value = false
  }

  function onCaptureClick (event) {
    if (!suppressNextClick) return
    suppressNextClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  async function render () {
    const token = ++renderToken
    const src = (props.code || '').trim()

    emit('before-clear')

    if (!src) {
      error.value = ''
      hasSvg.value = false
      baseSize = { width: 0, height: 0 }
      isPannable.value = false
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
      const svgEl = getSvgEl()
      if (svgEl) {
        if (zoom.value === 1) {
          measureBaseSize(svgEl)
        } else {
          applyZoom()
        }
        emit('rendered', svgEl)
      }
      updatePannable()
    } catch (err) {
      if (token !== renderToken) return
      error.value = err?.message || String(err)
      hasSvg.value = false
      baseSize = { width: 0, height: 0 }
      isPannable.value = false
      if (container.value) container.value.innerHTML = ''
    } finally {
      if (token === renderToken) loading.value = false
    }
  }

  watch(() => props.code, () => {
    zoom.value = 1
    baseSize = { width: 0, height: 0 }
  })

  watch([() => props.code, isDark], render, { immediate: true })

  onBeforeUnmount(() => {
    renderToken += 1
    emit('before-clear')
  })
</script>

<style scoped>
.mermaid-shell {
  position: relative;
  width: 100%;
}

.mermaid-zoom {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background-color: color-mix(in srgb, var(--bg-card) 88%, transparent);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(4px);
}

.mermaid-zoom__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 5px;
  border: 0;
  border-radius: 6px;
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  cursor: pointer;
  transition: color 0.14s ease, background-color 0.14s ease;
}

.mermaid-zoom__btn:hover:not(:disabled) {
  color: var(--text-primary);
  background-color: var(--bg-hover);
}

.mermaid-zoom__btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.mermaid-zoom__value {
  min-width: 42px;
}

.mermaid-wrap {
  position: relative;
  overflow: auto;
  width: 100%;
}

.mermaid-wrap.is-pannable {
  cursor: grab;
}

.mermaid-wrap.is-panning {
  cursor: grabbing;
  user-select: none;
}

.mermaid-host {
  display: block;
  min-width: var(--mermaid-min-width, auto);
  padding: 4px 0;
}

.mermaid-host :deep(svg) {
  display: block;
  height: auto;
  max-width: 100%;
  margin: 0 auto;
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

.mermaid-host.is-treeview :deep(svg) {
  width: auto;
  max-width: none;
  margin: 0 auto;
}

.mermaid-host.is-treeview :deep(.alr-tv-root) {
  fill: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.mermaid-host.is-treeview :deep(line.treeView-node-line) {
  stroke: var(--border-hover);
}

.mermaid-host.is-treeview :deep(g.alr-tv-row .alr-tv-bg) {
  fill: color-mix(in srgb, var(--tone) 8%, var(--bg-card));
  stroke: color-mix(in srgb, var(--tone) 42%, transparent);
  stroke-width: 1.2px;
  transition: fill 0.14s ease, stroke 0.14s ease;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-clickable) {
  cursor: pointer;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-clickable:hover .alr-tv-bg) {
  fill: color-mix(in srgb, var(--tone) 16%, var(--bg-card));
  stroke: var(--tone);
  stroke-width: 1.6px;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-active .alr-tv-bg) {
  fill: color-mix(in srgb, var(--tone) 20%, var(--bg-card));
  stroke: var(--tone);
  stroke-width: 2px;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-std) {
  cursor: help;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-std .alr-tv-bg) {
  fill: var(--bg-subtle);
  stroke: color-mix(in srgb, var(--alr-slate) 45%, transparent);
  stroke-width: 1.1px;
  stroke-dasharray: 4 3;
}

.mermaid-host.is-treeview :deep(g.alr-tv-row.is-std:hover .alr-tv-bg) {
  stroke: color-mix(in srgb, var(--alr-slate) 72%, transparent);
}

/* Sequence column colors by AL object category (Standard Codeunit / Custom Codeunit / Table / Page) */
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col rect.actor) {
  fill: color-mix(in srgb, var(--tone) 13%, var(--bg-card));
  stroke: color-mix(in srgb, var(--tone) 75%, transparent);
  stroke-width: 1.8px;
  rx: 6px;
  ry: 6px;
  transition: fill 0.14s ease, stroke 0.14s ease;
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col text.actor),
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col text.actor tspan) {
  fill: var(--tone-strong);
  font-weight: 600;
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col line.actor-line) {
  stroke: color-mix(in srgb, var(--tone) 45%, transparent);
  stroke-width: 1.6px;
  stroke-dasharray: 4 3;
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col g.actor-top.alr-seq-actor:hover rect.actor),
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col g.actor-bottom.alr-seq-actor:hover rect.actor) {
  fill: color-mix(in srgb, var(--tone) 22%, var(--bg-card));
  stroke: var(--tone);
}

/* Muted / recessed style for Standard objects (Page / Codeunit) so custom objects stand out */
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted rect.actor) {
  fill: var(--bg-subtle);
  stroke: color-mix(in srgb, var(--tone) 45%, transparent);
  stroke-width: 1.4px;
  stroke-dasharray: 4 3;
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted text.actor),
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted text.actor tspan) {
  fill: var(--text-secondary);
  font-weight: 500;
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted line.actor-line) {
  stroke: color-mix(in srgb, var(--tone) 28%, transparent);
}

.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted g.actor-top.alr-seq-actor:hover rect.actor),
.mermaid-host.is-sequence :deep(g.participant.alr-seq-col.is-muted g.actor-bottom.alr-seq-actor:hover rect.actor) {
  fill: color-mix(in srgb, var(--tone) 12%, var(--bg-subtle));
  stroke: color-mix(in srgb, var(--tone) 70%, transparent);
}

.mermaid-host.is-mindmap :deep(svg) {
  width: 100%;
  max-width: 100%;
  min-height: 220px;
}

/* Scope mindmap: neutral branches & connectors, leaf nodes colored by change status */
.mermaid-host.is-mindmap :deep(.mindmap-edges .edge) {
  stroke: var(--border-hover);
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-root .node-bkg) {
  fill: var(--text-primary);
  stroke: var(--text-primary);
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-root .mindmap-node-label),
.mermaid-host.is-mindmap :deep(.mindmap-node.scope-root text) {
  fill: var(--bg-card);
  font-weight: 700;
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-cat .node-bkg) {
  fill: var(--bg-subtle);
  stroke: var(--border-hover);
  stroke-width: 1.5px;
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-cat .mindmap-node-label),
.mermaid-host.is-mindmap :deep(.mindmap-node.scope-cat text) {
  fill: var(--text-primary);
  font-weight: 700;
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-status-added) {
  --scope-tone: var(--alr-emerald);
  --scope-text: var(--alr-emerald-strong);
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-status-modified) {
  --scope-tone: var(--alr-amber);
  --scope-text: var(--alr-amber-strong);
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-status-deleted) {
  --scope-tone: var(--alr-rose);
  --scope-text: var(--alr-rose-strong);
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-leaf .node-bkg) {
  fill: color-mix(in srgb, var(--scope-tone) 14%, var(--bg-card));
  stroke: color-mix(in srgb, var(--scope-tone) 70%, transparent);
  stroke-width: 1.5px;
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-leaf .mindmap-node-label),
.mermaid-host.is-mindmap :deep(.mindmap-node.scope-leaf text) {
  fill: var(--scope-text);
  font-weight: 600;
}

.mermaid-host.is-mindmap :deep(.mindmap-node.scope-leaf.alr-node-hoverable:hover .node-bkg) {
  fill: color-mix(in srgb, var(--scope-tone) 24%, var(--bg-card));
  stroke: var(--scope-tone);
  stroke-width: 2px;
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
