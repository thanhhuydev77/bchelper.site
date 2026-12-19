<!-- Color legend for function kinds used across the sequence diagram and inspector. -->
<template>
  <div class="kind-legend">
    <div class="kind-legend__items">
      <span
        v-for="(meta, kind) in FN_KINDS"
        :key="kind"
        class="kind-legend__item"
        :class="`alr-tone-${meta.tone}`"
      >
        <span class="kind-legend__swatch" :class="{ 'is-dashed': meta.dashed }" />
        {{ meta.label }}
      </span>
      <span class="kind-legend__item alr-tone-amber">
        <span class="kind-legend__swatch" />
        <code>var</code> Parameter
      </span>
    </div>
    <span>Click any card on the Sequence diagram to inspect details on the right</span>
  </div>
</template>

<script setup>
  import { FN_KINDS } from '@/utils/alReview/constants'
</script>

<style scoped>
.kind-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.kind-legend__items {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.kind-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.kind-legend__swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background-color: var(--tone);
}

.kind-legend__swatch.is-dashed {
  outline: 1px dashed color-mix(in srgb, var(--tone) 60%, #FFFFFF);
  outline-offset: 1px;
}
</style>
