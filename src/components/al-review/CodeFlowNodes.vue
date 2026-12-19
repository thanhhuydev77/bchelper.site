<!--
  Step 5 · Top-down control-flow graph of a function (`fn.cfg`).

  Recursive: a `decision` node renders its `noBranch` / `yesBranch` with this
  same component in compact mode. A node with `fnId` links to another function:
  custom functions are clickable (emit `open`), AL built-ins (`kind: "std"`) only
  show the hover preview.
-->
<template>
  <div class="cfg-list" :class="{ 'is-compact': compact }">
    <div v-for="item in items" :key="item.key" class="cfg-item">
      <!-- Start -->
      <div v-if="item.node.type === 'start'" class="cfg-start" :title="item.node.text || 'Start'" />

      <!-- End -->
      <template v-else-if="item.node.type === 'end'">
        <div class="cfg-end" :title="item.node.text || 'End'"><span /></div>
        <div class="cfg-end__text">{{ item.node.text || 'End' }}</div>
      </template>

      <!-- Decision -->
      <template v-else-if="item.node.type === 'decision'">
        <component
          :is="item.clickable ? 'button' : 'div'"
          class="cfg-decision"
          :class="{ 'is-clickable': item.clickable, 'is-std': item.isStd }"
          :title="item.clickable ? `Click to inspect ${item.child.name}` : undefined"
          :type="item.clickable ? 'button' : undefined"
          v-on="item.child ? tooltip.listeners(item.child) : {}"
          @click="item.clickable && open(item.node.fnId)"
        >
          <svg :aria-label="item.decision.text" class="cfg-decision__svg" role="img" viewBox="0 0 400 132">
            <polygon class="cfg-decision__shape" points="200,6 386,66 200,126 14,66" />
            <text
              v-for="line in item.decision.lines"
              :key="line.y"
              class="cfg-decision__text"
              text-anchor="middle"
              x="200"
              :y="line.y"
            >{{ line.text }}</text>
            <text
              v-if="item.child"
              class="cfg-decision__sub"
              text-anchor="middle"
              x="200"
              :y="item.decision.subY"
            >{{ item.child.name }}{{ item.clickable ? ' ↘' : '' }}</text>
          </svg>
        </component>

        <div v-if="item.hasSplit" class="cfg-split">
          <div class="cfg-stem" />
          <div class="cfg-branches">
            <div v-for="branch in BRANCHES" :key="branch.key" class="cfg-branch" :class="`is-${branch.key}`">
              <div class="cfg-branch__bar" />
              <div class="cfg-branch__drop"><span class="cfg-arrow" /></div>
              <span class="cfg-branch__label">{{ branch.label }}</span>
              <CodeFlowNodes
                compact
                :functions="functions"
                :nodes="item.node[branch.field] || []"
                @open="open"
              />
            </div>
          </div>
        </div>
      </template>

      <!-- Process / Error / Exit: linked to a custom function -->
      <button
        v-else-if="item.clickable"
        class="cfg-box is-linked"
        :class="`is-${item.node.type}`"
        type="button"
        v-on="tooltip.listeners(item.child)"
        @click="open(item.node.fnId)"
      >
        <span class="cfg-box__top">
          <span class="cfg-box__kind">{{ item.label }}</span>
          <span class="alr-chip" :class="`alr-tone-${kindTone(item.child.kind)}`">{{ item.child.badge }} ↘</span>
        </span>
        <span class="cfg-box__title">{{ item.child.purpose || item.node.text }}</span>
        <span class="cfg-box__fn alr-mono">{{ item.child.name }}</span>
      </button>

      <!-- Process / Error / Exit: linked to an AL built-in (hover only) -->
      <div
        v-else-if="item.isStd"
        class="cfg-box is-linked is-std"
        :class="`is-${item.node.type}`"
        v-on="tooltip.listeners(item.child)"
      >
        <span class="cfg-box__top">
          <span class="cfg-box__kind">{{ item.label }}</span>
          <span class="alr-chip" :class="`alr-tone-${kindTone(item.child.kind)}`">{{ item.child.badge }}</span>
        </span>
        <span class="cfg-box__title">{{ item.child.purpose || item.node.text }}</span>
        <span class="cfg-box__fn alr-mono">{{ item.child.name }}</span>
      </div>

      <!-- Process / Error / Exit: plain step -->
      <div v-else class="cfg-box is-plain" :class="`is-${item.node.type}`">
        <span class="cfg-box__kind">{{ item.label }}</span>
        <span class="cfg-box__text alr-mono">{{ item.node.text }}</span>
      </div>

      <div v-if="item.showConnector" class="cfg-connector"><span class="cfg-arrow" /></div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { isClickableFn, kindTone } from '@/utils/alReview/constants'
  import { wrapText } from '@/utils/alReview/text'

  const props = defineProps({
    nodes: { type: Array, default: () => [] },
    functions: { type: Object, required: true },
    compact: { type: Boolean, default: false },
  })

  const emit = defineEmits(['open'])

  const tooltip = useFnTooltip()

  const BRANCHES = [
    { key: 'no', label: 'No', field: 'noBranch' },
    { key: 'yes', label: 'Yes', field: 'yesBranch' },
  ]

  const BOX_LABELS = { error: 'ERROR / BLOCK', exit: 'EXIT' }
  const LINE_HEIGHT = 14

  /** Text lines and sub-label position inside the 400×132 decision diamond. */
  function buildDecision (node, child) {
    const text = child?.purpose ? `${child.purpose}?` : node.text
    const lines = wrapText(text, props.compact ? 20 : 24)
    const blockHeight = lines.length * LINE_HEIGHT + (child ? 15 : 0)
    const startY = 66 - blockHeight / 2 + 10
    return {
      text,
      lines: lines.map((line, i) => ({ text: line, y: startY + i * LINE_HEIGHT })),
      subY: startY + lines.length * LINE_HEIGHT + 3,
    }
  }

  const items = computed(() => props.nodes.map((node, idx) => {
    const child = node.fnId ? props.functions[node.fnId] || null : null
    const isDecision = node.type === 'decision'
    const hasSplit = isDecision && (Array.isArray(node.noBranch) || Array.isArray(node.yesBranch))
    return {
      key: idx,
      node,
      child,
      clickable: isClickableFn(child),
      isStd: child?.kind === 'std',
      label: BOX_LABELS[node.type] || 'PROCESS',
      decision: isDecision ? buildDecision(node, child) : null,
      hasSplit,
      showConnector: idx < props.nodes.length - 1 && !hasSplit,
    }
  }))

  function open (fnId) {
    tooltip.hide()
    emit('open', fnId)
  }
</script>

<style scoped>
.cfg-list,
.cfg-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

/* Connectors */
.cfg-connector,
.cfg-stem,
.cfg-branch__drop {
  position: relative;
  width: 2px;
  height: 20px;
  margin: 0 auto;
  background-color: var(--border-hover);
}

.is-compact .cfg-connector,
.cfg-stem {
  height: 14px;
}

.cfg-arrow {
  position: absolute;
  bottom: -2px;
  left: -3px;
  width: 8px;
  height: 8px;
  border-right: 2px solid var(--border-hover);
  border-bottom: 2px solid var(--border-hover);
  transform: rotate(45deg);
}

/* Start / End */
.cfg-start {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background-color: var(--text-primary);
  box-shadow: 0 0 0 4px var(--bg-subtle);
}

.cfg-end {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 2px solid var(--alr-emerald-strong);
  background-color: var(--bg-card);
}

.cfg-end span {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background-color: var(--alr-emerald);
}

.is-compact .cfg-start { width: 16px; height: 16px; }
.is-compact .cfg-end { width: 20px; height: 20px; }
.is-compact .cfg-end span { width: 10px; height: 10px; }

.cfg-end__text {
  margin-top: 4px;
  font-size: 0.6rem;
  font-weight: 500;
  text-align: center;
  color: var(--text-muted);
}

/* Decision */
.cfg-decision {
  display: block;
  width: 100%;
  max-width: 360px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
}

.is-compact .cfg-decision {
  max-width: 260px;
}

.cfg-decision.is-clickable {
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.cfg-decision.is-clickable:hover {
  opacity: 0.88;
}

.cfg-decision.is-std {
  cursor: help;
}

.cfg-decision__svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.cfg-decision__shape {
  stroke-width: 2;
  fill: color-mix(in srgb, var(--alr-amber) 12%, transparent);
  stroke: var(--alr-amber);
}

.cfg-decision.is-std .cfg-decision__shape {
  stroke: var(--alr-cyan);
  stroke-dasharray: 6 4;
}

.cfg-decision__text {
  font-size: 11.5px;
  font-weight: 600;
  fill: var(--text-primary);
}

.is-compact .cfg-decision__text {
  font-size: 12.5px;
}

.cfg-decision__sub {
  font-family: var(--font-mono);
  font-size: 9.5px;
  fill: var(--text-muted);
}

/* Yes / No split */
.cfg-split {
  width: 100%;
}

.cfg-branches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
}

.cfg-branch {
  --branch: var(--alr-rose);
  --branch-strong: var(--alr-rose-strong);

  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 6px;
}

.cfg-branch.is-yes {
  --branch: var(--alr-emerald);
  --branch-strong: var(--alr-emerald-strong);
}

.cfg-branch__bar {
  width: 50%;
  height: 2px;
  align-self: flex-end;
  background-color: var(--branch);
}

.cfg-branch.is-yes .cfg-branch__bar {
  align-self: flex-start;
}

.cfg-branch__drop {
  height: 16px;
  background-color: var(--branch);
}

.cfg-branch__drop .cfg-arrow {
  border-color: var(--branch);
}

.cfg-branch__label {
  margin-bottom: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 0.6rem;
  font-weight: 700;
  color: var(--branch-strong);
  background-color: color-mix(in srgb, var(--branch) 15%, transparent);
  border: 1px solid color-mix(in srgb, var(--branch) 30%, transparent);
}

/* Process / Error / Exit boxes */
.cfg-box {
  --box: var(--border-hover);

  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 384px;
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 0.75rem;
  text-align: left;
  color: var(--text-primary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--box);
}

.is-compact .cfg-box {
  max-width: none;
  padding: 6px 10px;
  font-size: 0.66rem;
}

.cfg-box.is-error {
  --box: var(--alr-rose);

  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 15%, transparent);
}

.cfg-box.is-exit {
  --box: color-mix(in srgb, var(--alr-emerald) 60%, transparent);

  border-radius: 999px;
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 10%, transparent);
}

.cfg-box.is-plain {
  align-items: center;
  text-align: center;
}

.cfg-box.is-linked {
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
}

.cfg-box.is-linked:not(.is-std):hover {
  transform: translateY(-1px);
  border-color: var(--alr-sky);
  box-shadow: 0 4px 14px -4px color-mix(in srgb, var(--alr-sky) 40%, transparent);
}

.cfg-box.is-std {
  border-style: dashed;
  cursor: help;
}

.cfg-box__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 6px;
  margin-bottom: 2px;
}

.cfg-box__kind {
  white-space: nowrap;
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.7;
}

.cfg-box__title {
  font-weight: 600;
  line-height: 1.35;
  color: var(--text-primary);
}

.cfg-box__fn {
  margin-top: 2px;
  font-size: 0.6rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cfg-box__text {
  font-weight: 500;
  line-height: 1.35;
}
</style>
