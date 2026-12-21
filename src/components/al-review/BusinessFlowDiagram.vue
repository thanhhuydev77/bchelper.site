<!-- Step 1 · Business flowchart rendered with Mermaid. -->
<template>
  <ReviewSection
    :badge="data.diagramType || 'Flowchart'"
    :collapsed="collapsed"
    collapsible
    step="1"
    :subtitle="data.subtitle || 'Imported from JSON'"
    :title="data.title || 'Business Flow'"
    tone="blue"
  >
    <MermaidDiagram
      :code="diagram.code"
      variant="flowchart"
      @before-clear="cleanupListeners"
      @rendered="bindInteractions"
    />
  </ReviewSection>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { buildBusinessFlowMermaid, findFlowchartNodeElements } from '@/utils/alReview/mermaidBuilders'
  import { useIsDarkMode } from '@/utils/alReview/mermaidRenderer'
  import MermaidDiagram from './MermaidDiagram.vue'
  import ReviewSection from './ReviewSection.vue'

  const props = defineProps({
    data: { type: Object, required: true },
    collapsed: { type: Boolean, default: false },
  })

  const tooltip = useFnTooltip()
  const isDark = useIsDarkMode()

  const diagram = computed(() => buildBusinessFlowMermaid(props.data, isDark.value))

  let disposers = []

  function cleanupListeners () {
    for (const dispose of disposers) dispose()
    disposers = []
    tooltip.hide()
  }

  function bindInteractions (svgEl) {
    cleanupListeners()
    const matches = findFlowchartNodeElements(svgEl, diagram.value.nodeMeta)
    for (const { el, meta: node } of matches) {
      if (!node?.sub) continue
      el.classList.add('alr-node-hoverable')
      const listeners = tooltip.noteListeners({ title: node.label || node.id, text: node.sub })
      for (const [event, handler] of Object.entries(listeners)) {
        el.addEventListener(event, handler)
        disposers.push(() => el.removeEventListener(event, handler))
      }
    }
  }
</script>
