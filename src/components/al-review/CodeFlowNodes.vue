<!--
  Step 5 · Top-down control-flow graph of a function (`fn.cfg`), rendered with Mermaid.
  Custom child functions are clickable (emit `open`) and show hover I/O previews;
  AL built-ins (`kind: "std"`) render dashed and show hover previews only.
-->
<template>
  <div class="cfg-mermaid">
    <MermaidDiagram
      v-if="diagram.code"
      :code="diagram.code"
      variant="flowchart"
      @before-clear="cleanupListeners"
      @rendered="bindInteractions"
    />
    <div v-else class="cfg-empty alr-muted">
      No control-flow steps defined for this function.
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { buildCodeFlowMermaid, findFlowchartNodeElements } from '@/utils/alReview/mermaidBuilders'
  import { useIsDarkMode } from '@/utils/alReview/mermaidRenderer'
  import MermaidDiagram from './MermaidDiagram.vue'

  const props = defineProps({
    nodes: { type: Array, default: () => [] },
    functions: { type: Object, required: true },
  })

  const emit = defineEmits(['open'])

  const tooltip = useFnTooltip()
  const isDark = useIsDarkMode()

  const diagram = computed(() => buildCodeFlowMermaid(props.nodes, props.functions, isDark.value))

  let disposers = []

  function cleanupListeners () {
    for (const dispose of disposers) dispose()
    disposers = []
    tooltip.hide()
  }

  function addListener (el, event, handler) {
    el.addEventListener(event, handler)
    disposers.push(() => el.removeEventListener(event, handler))
  }

  function bindInteractions (svgEl) {
    cleanupListeners()
    const matches = findFlowchartNodeElements(svgEl, diagram.value.nodeMeta)

    for (const { el, meta } of matches) {
      if (!meta?.child) continue

      const listeners = tooltip.listeners(meta.child)
      for (const [event, handler] of Object.entries(listeners)) {
        addListener(el, event, handler)
      }

      if (meta.clickable) {
        el.classList.add('alr-node-clickable')
        addListener(el, 'click', () => {
          tooltip.hide()
          emit('open', meta.node.fnId)
        })
      } else if (meta.isStd) {
        el.classList.add('alr-node-hoverable')
      }
    }
  }
</script>

<style scoped>
.cfg-mermaid {
  width: 100%;
}

.cfg-empty {
  padding: 16px;
  font-size: 0.75rem;
  text-align: center;
}
</style>
