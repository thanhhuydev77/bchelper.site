<!--
  Card shell shared by every review step: numbered badge, title, subtitle,
  header actions and an optional collapse toggle.

  Slots: default (body) · subtitle · actions · subheader (full-width bar under the header)
-->
<template>
  <section class="review-section">
    <header class="review-section__header">
      <div class="review-section__heading">
        <span class="alr-step-badge" :class="`alr-tone-${tone}`">{{ step }}</span>
        <div class="review-section__titles">
          <h2 class="review-section__title">{{ title }}</h2>
       
        </div>
      </div>

      <div class="review-section__actions">
        <span v-if="badge" class="alr-chip alr-tone-slate">{{ badge }}</span>
        <slot name="actions" />
        <v-btn
          v-if="collapsible"
          :aria-expanded="String(!isCollapsed)"
          size="x-small"
          variant="outlined"
          @click="isCollapsed = !isCollapsed"
        >
          {{ isCollapsed ? 'Expand' : 'Collapse' }}
        </v-btn>
      </div>
    </header>

    <slot name="subheader" />

    <div v-show="!isCollapsed" class="review-section__body">
      <slot />
    </div>
  </section>
</template>

<script setup>
  import { ref, watch } from 'vue'

  const props = defineProps({
    step: { type: String, required: true },
    tone: { type: String, default: 'sky' },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    badge: { type: String, default: '' },
    collapsible: { type: Boolean, default: false },
    collapsed: { type: Boolean, default: false },
  })

  const isCollapsed = ref(props.collapsed)

  watch(() => props.collapsed, value => {
    isCollapsed.value = value
  })
</script>

<style scoped>
.review-section {
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.review-section__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color);
}

.review-section__heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.review-section__titles {
  min-width: 0;
}

.review-section__title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
}

.review-section__subtitle {
  margin: 1px 0 0;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.review-section__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.review-section__body {
  padding: 16px;
}

@media (min-width: 600px) {
  .review-section__body {
    padding: 20px;
  }
}
</style>
