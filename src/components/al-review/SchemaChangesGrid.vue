<!-- Step 1b · Table & Page structure changes, shown as 3–5 cards per row. -->
<template>
  <ReviewSection collapsible step="1b" title="Table & Page Structure Changes" tone="violet">
    <template #subtitle>
      Displays 3–5 Tables/Pages per row · Driven by <code class="alr-mono">step1b_schema</code>
    </template>

    <template #actions>
      <div class="alr-seg alr-tone-violet cols-picker" title="Cards per row">
        <span class="alr-seg__label">Cols:</span>
        <button
          v-for="n in COLUMN_OPTIONS"
          :key="n"
          class="alr-seg__btn"
          :class="{ 'is-active': cols === n }"
          type="button"
          @click="cols = n"
        >
          {{ n }}
        </button>
      </div>

      <div class="alr-seg alr-tone-violet">
        <button
          v-for="option in VIEW_OPTIONS"
          :key="option.value"
          class="alr-seg__btn"
          :class="{ 'is-active': view === option.value }"
          type="button"
          @click="view = option.value"
        >
          {{ option.label }}
        </button>
      </div>
    </template>

    <div class="schema-grid" :class="`cols-${cols}`">
      <SchemaCard
        v-for="(item, idx) in schema.items"
        :key="item.id || idx"
        :color="item.color || SCHEMA_COLORS[idx % SCHEMA_COLORS.length]"
        :item="item"
        :show-page="view !== 'table'"
        :show-table="view !== 'page'"
      />
    </div>

    <footer class="schema-footer">
      <div class="schema-footer__relations alr-mono">
        {{ schema.relations || `${schema.items.length} Tables/Pages` }}
      </div>
      <span v-if="schema.checkNote" class="schema-footer__check">✓ {{ schema.checkNote }}</span>
    </footer>
  </ReviewSection>
</template>

<script setup>
  import { ref, watch } from 'vue'
  import { SCHEMA_COLORS } from '@/utils/alReview/constants'
  import ReviewSection from './ReviewSection.vue'
  import SchemaCard from './SchemaCard.vue'

  const props = defineProps({
    schema: { type: Object, required: true },
  })

  const COLUMN_OPTIONS = [3, 4, 5]
  const VIEW_OPTIONS = [
    { value: 'both', label: 'All' },
    { value: 'table', label: 'TableExt' },
    { value: 'page', label: 'PageExt' },
  ]

  /** 3 columns by default, more when there are more cards (max 5). */
  const defaultCols = count => Math.min(5, Math.max(3, count))

  const cols = ref(defaultCols(props.schema.items.length))
  const view = ref('both')

  watch(() => props.schema, schema => {
    cols.value = defaultCols(schema.items.length)
  })
</script>

<style scoped>
.cols-picker {
  display: none;
}

@media (min-width: 768px) {
  .cols-picker {
    display: inline-flex;
  }
}

.schema-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}

@media (min-width: 640px) {
  .schema-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (min-width: 768px) {
  .schema-grid.cols-4,
  .schema-grid.cols-5 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@media (min-width: 1024px) {
  .schema-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .schema-grid.cols-5 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}

@media (min-width: 1280px) {
  .schema-grid.cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .schema-grid.cols-5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}

.schema-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 0.7rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.schema-footer__relations {
  min-width: 0;
  font-size: 0.66rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-footer__check {
  flex-shrink: 0;
  font-weight: 500;
  color: var(--alr-emerald-strong);
}
</style>
