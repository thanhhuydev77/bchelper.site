<!-- Step 1 · Business flowchart. Geometry comes from utils/alReview/businessFlowLayout.js. -->
<template>
  <ReviewSection
    :badge="data.diagramType || 'Flowchart'"
    collapsible
    step="1"
    :subtitle="data.subtitle || 'Imported from JSON'"
    :title="data.title || 'Business Flow'"
    tone="blue"
  >
    <div class="bf-scroll">
      <svg
        :aria-label="data.title || 'Business flow'"
        class="bf-svg"
        role="img"
        :viewBox="`0 0 ${layout.width} ${layout.height}`"
      >
        <defs>
          <marker
            v-for="tone in EDGE_TONES"
            :id="`bf-arrow-${tone}`"
            :key="tone"
            markerHeight="8"
            markerWidth="8"
            orient="auto"
            refX="7"
            refY="4"
          >
            <path :class="`bf-arrow bf-arrow--${tone}`" d="M0,1 L7,4 L0,7 Z" />
          </marker>
        </defs>

        <g v-for="edge in layout.edges" :key="edge.key">
          <path
            :class="`bf-edge bf-edge--${edge.tone}`"
            :d="edge.d"
            :marker-end="`url(#bf-arrow-${edge.tone})`"
          />
          <text
            v-if="edge.label"
            :class="`bf-edge-label bf-edge-label--${edge.tone}`"
            :text-anchor="edge.label.anchor"
            :x="edge.label.x"
            :y="edge.label.y"
          >{{ edge.label.text }}</text>
        </g>

        <g v-for="node in layout.nodes" :key="node.id" :class="`bf-node bf-node--${node.type}`">
          <polygon
            v-if="node.type === 'decision'"
            class="bf-shape"
            :points="diamondPoints(node)"
          />
          <rect
            v-else
            class="bf-shape"
            :height="node.h"
            rx="10"
            :width="node.w"
            :x="node.x - node.w / 2"
            :y="node.y - node.h / 2"
          />
          <text
            v-for="(line, i) in node.lines"
            :key="i"
            class="bf-label"
            text-anchor="middle"
            :x="node.x"
            :y="line.y"
          >{{ line.text }}</text>
          <text
            v-if="node.sub"
            class="bf-sub"
            text-anchor="middle"
            :x="node.x"
            :y="node.sub.y"
          >{{ node.sub.text }}</text>
        </g>
      </svg>
    </div>
  </ReviewSection>
</template>

<script setup>
  import { computed } from 'vue'
  import { layoutBusinessFlow } from '@/utils/alReview/businessFlowLayout'
  import ReviewSection from './ReviewSection.vue'

  const props = defineProps({
    data: { type: Object, required: true },
  })

  const EDGE_TONES = ['default', 'success', 'error']

  const layout = computed(() => layoutBusinessFlow(props.data))

  function diamondPoints ({ x, y, w, h }) {
    return `${x},${y - h / 2} ${x + w / 2},${y} ${x},${y + h / 2} ${x - w / 2},${y}`
  }
</script>

<style scoped>
.bf-scroll {
  overflow-x: auto;
}

.bf-svg {
  display: block;
  width: 100%;
  min-width: 680px;
  height: auto;
}

/* Edges */
.bf-edge {
  fill: none;
  stroke-width: 2;
}

.bf-edge--default { stroke: var(--border-hover); }
.bf-edge--success { stroke: var(--alr-emerald); }
.bf-edge--error { stroke: var(--alr-rose); }

.bf-arrow--default { fill: var(--border-hover); }
.bf-arrow--success { fill: var(--alr-emerald); }
.bf-arrow--error { fill: var(--alr-rose); }

.bf-edge-label {
  font-size: 11px;
  font-weight: 600;
}

.bf-edge-label--default { fill: var(--text-secondary); }
.bf-edge-label--success { fill: var(--alr-emerald-strong); }
.bf-edge-label--error { fill: var(--alr-rose); }

/* Nodes */
.bf-shape {
  stroke-width: 1.6;
  fill: var(--bg-subtle);
  stroke: var(--border-hover);
}

.bf-label {
  font-size: 11.5px;
  font-weight: 600;
  fill: var(--text-primary);
}

.bf-sub {
  font-size: 10px;
  fill: var(--text-muted);
}

.bf-node--start .bf-shape {
  stroke: color-mix(in srgb, var(--alr-blue) 60%, transparent);
}

.bf-node--decision .bf-shape {
  fill: color-mix(in srgb, var(--alr-amber) 12%, transparent);
  stroke: color-mix(in srgb, var(--alr-amber) 70%, transparent);
}

.bf-node--error .bf-shape {
  fill: color-mix(in srgb, var(--alr-rose) 15%, transparent);
  stroke: var(--alr-rose);
}

.bf-node--error .bf-label,
.bf-node--error .bf-sub {
  fill: var(--alr-rose-strong);
}

.bf-node--success .bf-shape {
  fill: color-mix(in srgb, var(--alr-emerald) 15%, transparent);
  stroke: var(--alr-emerald);
}

.bf-node--success .bf-label,
.bf-node--success .bf-sub {
  fill: var(--alr-emerald-strong);
}
</style>
