<!-- Task title / metadata plus the 5-step review checklist. -->
<template>
  <section class="task-banner">
    <div class="task-banner__info">
      <div class="task-banner__meta-row">
        <span class="alr-chip alr-tone-indigo task-banner__badge">{{ task.badge }}</span>
        <span class="task-banner__meta">{{ task.meta }}</span>
      </div>
      <h2 class="task-banner__title">{{ task.title }}</h2>
    </div>

    <div aria-label="Review checklist" class="task-banner__checklist" role="group">
      <button
        v-for="item in CHECKLIST_ITEMS"
        :key="item.id"
        :aria-pressed="String(Boolean(checked[item.id]))"
        class="check-pill"
        :class="{ 'is-checked': checked[item.id] }"
        type="button"
        @click="emit('toggle', item.id)"
      >
        <span class="check-pill__box">
          <v-icon v-if="checked[item.id]" size="11">mdi-check-bold</v-icon>
        </span>
        {{ item.label }}
      </button>
    </div>
  </section>
</template>

<script setup>
  import { CHECKLIST_ITEMS } from '@/utils/alReview/constants'

  defineProps({
    task: { type: Object, required: true },
    checked: { type: Object, required: true },
  })

  const emit = defineEmits(['toggle'])
</script>

<style scoped>
.task-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.task-banner__info {
  min-width: 0;
  flex: 1 1 360px;
}

.task-banner__meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.task-banner__badge {
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.task-banner__meta {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.task-banner__title {
  margin: 0;
  font-size: clamp(1rem, 1.6vw, 1.125rem);
  font-weight: 600;
  line-height: 1.4;
  color: var(--text-primary);
}

.task-banner__checklist {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.check-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.check-pill:hover {
  border-color: var(--border-hover);
}

.check-pill__box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1px solid var(--border-hover);
}

.check-pill.is-checked {
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 14%, transparent);
  border-color: color-mix(in srgb, var(--alr-emerald) 40%, transparent);
}

.check-pill.is-checked .check-pill__box {
  color: #FFFFFF;
  background-color: var(--alr-emerald);
  border-color: var(--alr-emerald);
}
</style>
