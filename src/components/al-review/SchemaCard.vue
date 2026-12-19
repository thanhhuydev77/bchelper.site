<!-- One Table/Page card of Step 1b: table extension fields and page extension changes. -->
<template>
  <article class="schema-card alr-soft" :class="`alr-tone-${color}`">
    <header class="schema-card__header">
      <div class="schema-card__titles">
        <div class="schema-card__title" :title="item.title">{{ item.title }}</div>
        <div v-if="item.subtitle" class="schema-card__subtitle alr-mono">{{ item.subtitle }}</div>
      </div>
      <span v-if="item.role" class="alr-chip">{{ item.role }}</span>
    </header>

    <div v-if="showTable && item.table" class="schema-block">
      <div class="schema-block__head alr-mono">
        <span class="schema-block__name" :title="item.table.title">{{ item.table.title }}</span>
        <span v-if="item.table.badge" class="schema-block__badge is-added">{{ item.table.badge }}</span>
      </div>
      <div class="schema-block__body alr-mono">
        <div
          v-for="field in item.table.fields || []"
          :key="field.name"
          class="schema-field"
          :class="{ 'is-new': field.isNew }"
        >
          <span class="schema-field__name">{{ field.isNew ? '+ ' : '' }}{{ field.name }}</span>
          <span class="schema-field__meta">{{ field.meta || '' }}</span>
        </div>
      </div>
    </div>

    <div v-if="showPage && item.page" class="schema-block">
      <div class="schema-block__head alr-mono">
        <span class="schema-block__name" :title="item.page.title">{{ item.page.title }}</span>
        <span
          v-if="item.page.badge"
          class="schema-block__badge"
          :class="isReadOnly ? 'is-readonly' : 'is-editable'"
        >{{ item.page.badge }}</span>
      </div>
      <div class="schema-block__body">
        <div v-if="item.page.group" class="schema-page-group">
          Group: <span class="alr-mono">{{ item.page.group }}</span>
        </div>
        <div v-for="change in item.page.changes || []" :key="change" class="schema-page-change alr-mono">
          {{ change }}
        </div>
      </div>
    </div>
  </article>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    item: { type: Object, required: true },
    color: { type: String, required: true },
    showTable: { type: Boolean, default: true },
    showPage: { type: Boolean, default: true },
  })

  const isReadOnly = computed(() => (props.item.page?.badge || '').toLowerCase().includes('read'))
</script>

<style scoped>
.schema-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px;
  border-radius: 12px;
}

.schema-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
}

.schema-card__titles {
  min-width: 0;
}

.schema-card__title {
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-card__subtitle {
  margin-top: 2px;
  font-size: 0.6rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-block {
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
}

.schema-block__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 4px 8px;
  font-size: 0.63rem;
  font-weight: 600;
  background-color: var(--bg-subtle);
}

.schema-block__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-block__badge {
  flex-shrink: 0;
}

.schema-block__badge.is-added { color: var(--alr-emerald-strong); }
.schema-block__badge.is-readonly { color: var(--alr-amber-strong); }
.schema-block__badge.is-editable { color: var(--alr-sky-strong); }

.schema-block__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  font-size: 0.66rem;
  color: var(--text-secondary);
}

.schema-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  color: var(--text-muted);
}

.schema-field.is-new {
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--alr-emerald) 30%, transparent);
}

.schema-field__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-field__meta {
  flex-shrink: 0;
  font-size: 0.6rem;
}

.schema-page-group {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schema-page-group .alr-mono {
  font-weight: 600;
}

.schema-page-change {
  font-size: 0.63rem;
  color: var(--alr-emerald-strong);
  overflow-wrap: anywhere;
}
</style>
