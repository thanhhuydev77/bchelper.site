<!-- Task title / identity metadata, 5-step review checklist, and Review Outcome panel. -->
<template>
  <section class="task-banner">
    <div class="task-banner__top">
      <div class="task-banner__info">
        <div class="task-banner__meta-row">
          <span class="alr-chip alr-tone-indigo task-banner__badge">{{ task.badge }}</span>
          <span v-if="identity?.taskId" class="task-banner__id alr-mono">
            {{ identity.taskId }}<span class="alr-muted">@</span>{{ identity.revision }}
            <span v-if="identity.isLocal" class="local-tag">(local)</span>
          </span>
          <span v-if="task.meta" class="task-banner__meta">{{ task.meta }}</span>
        </div>
        <h2 class="task-banner__title">{{ task.title }}</h2>
      </div>

      <div class="task-banner__controls">
        <div aria-label="Review checklist" class="task-banner__checklist" role="group">
          <button
            v-for="item in CHECKLIST_ITEMS"
            :key="item.id"
            :aria-pressed="String(Boolean(checked[item.id]))"
            class="check-pill"
            :class="{ 'is-checked': checked[item.id] }"
            :title="item.question"
            type="button"
            @click="emit('toggle', item.id)"
          >
            <span class="check-pill__box">
              <v-icon v-if="checked[item.id]" size="11">mdi-check-bold</v-icon>
            </span>
            {{ item.label }}
          </button>
        </div>

        <div class="outcome-bar">
          <label class="outcome-bar__label" for="alr-outcome-select">Outcome:</label>
          <select
            id="alr-outcome-select"
            class="outcome-select"
            :class="`alr-tone-${outcomeMeta.tone}`"
            :value="outcome"
            @change="onOutcomeChange($event.target.value)"
          >
            <option v-for="opt in REVIEW_OUTCOMES" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <button
            :aria-expanded="String(notesOpen)"
            class="notes-toggle"
            :class="{ 'has-content': hasNotes }"
            type="button"
            @click="notesOpen = !notesOpen"
          >
            <v-icon size="13">{{ notesOpen ? 'mdi-chevron-up' : 'mdi-text-box-edit-outline' }}</v-icon>
            Findings{{ hasNotes ? ' •' : '' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="notesOpen" class="task-banner__notes">
      <div class="notes-field">
        <label class="alr-section-label" for="alr-findings-input">Findings &amp; Verification Notes</label>
        <textarea
          id="alr-findings-input"
          class="notes-input"
          placeholder="Ghi nhận findings, điểm cần xác minh, hoặc lý do Changes requested / Blocked..."
          rows="2"
          :value="findings"
          @input="emit('set-findings', $event.target.value)"
        />
      </div>

      <div class="notes-field notes-field--url">
        <label class="alr-section-label" for="alr-evidence-input">Test Evidence Link</label>
        <div class="evidence-row">
          <input
            id="alr-evidence-input"
            class="notes-input alr-mono"
            placeholder="https://..."
            type="url"
            :value="evidenceUrl"
            @input="emit('set-evidence-url', $event.target.value)"
          >
          <a
            v-if="safeEvidenceUrl"
            class="evidence-link"
            :href="safeEvidenceUrl"
            rel="noopener noreferrer"
            target="_blank"
            title="Open test evidence"
          >
            <v-icon size="14">mdi-open-in-new</v-icon>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { CHECKLIST_ITEMS, REVIEW_OUTCOME_MAP, REVIEW_OUTCOMES } from '@/utils/alReview/constants'

  const props = defineProps({
    task: { type: Object, required: true },
    identity: { type: Object, default: null },
    checked: { type: Object, required: true },
    outcome: { type: String, default: 'pending' },
    findings: { type: String, default: '' },
    evidenceUrl: { type: String, default: '' },
  })

  const emit = defineEmits(['toggle', 'set-outcome', 'set-findings', 'set-evidence-url'])

  const notesOpen = ref(Boolean(props.findings || props.evidenceUrl))
  const outcomeMeta = computed(() => REVIEW_OUTCOME_MAP[props.outcome] || REVIEW_OUTCOME_MAP.pending)
  const hasNotes = computed(() => Boolean(props.findings.trim() || props.evidenceUrl.trim()))

  const safeEvidenceUrl = computed(() => {
    const raw = props.evidenceUrl.trim()
    return /^https?:\/\//i.test(raw) ? raw : ''
  })

  function onOutcomeChange (value) {
    emit('set-outcome', value)
    if (value === 'changes_requested' || value === 'blocked') {
      notesOpen.value = true
    }
  }
</script>

<style scoped>
.task-banner {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.task-banner__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.task-banner__info {
  min-width: 0;
  flex: 1 1 320px;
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

.task-banner__id {
  padding: 1px 7px;
  border-radius: 6px;
  font-size: 0.66rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.local-tag {
  margin-left: 3px;
  color: var(--alr-amber-strong);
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

.task-banner__controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

@media (max-width: 900px) {
  .task-banner__controls {
    align-items: flex-start;
  }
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

.outcome-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.outcome-bar__label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-muted);
}

.outcome-select {
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--tone-strong);
  background-color: color-mix(in srgb, var(--tone) 12%, var(--bg-card));
  border: 1px solid color-mix(in srgb, var(--tone) 42%, transparent);
  cursor: pointer;
}

.outcome-select option {
  color: var(--text-primary);
  background-color: var(--bg-card);
}

.notes-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 8px;
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  cursor: pointer;
}

.notes-toggle:hover {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.notes-toggle.has-content {
  color: var(--alr-sky-strong);
  border-color: color-mix(in srgb, var(--alr-sky) 40%, transparent);
}

.task-banner__notes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

@media (min-width: 768px) {
  .task-banner__notes {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  }
}

.notes-field {
  min-width: 0;
}

.notes-field .alr-section-label {
  margin-bottom: 5px;
}

.notes-input {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 0.74rem;
  line-height: 1.45;
  color: var(--text-primary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  resize: vertical;
}

.notes-input:focus {
  outline: none;
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 2px var(--brand-soft);
}

.evidence-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.evidence-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: var(--alr-sky-strong);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.evidence-link:hover {
  border-color: var(--alr-sky);
}
</style>
