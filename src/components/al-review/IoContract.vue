<!-- Step 4 · Input parameters, outputs and conditional Commit() warning. -->
<template>
  <div class="io-contract">
    <div v-if="commitInfo.detected" class="io-commit-warning" role="alert">
      <v-icon class="io-commit-warning__icon" size="16">mdi-alert-outline</v-icon>
      <div class="io-commit-warning__body">
        <div class="io-commit-warning__title">Commit() Warning</div>
        <div class="io-commit-warning__text">{{ commitInfo.message }}</div>
      </div>
    </div>

    <div>
      <h4 class="alr-section-label">Input Parameters</h4>
      <div class="io-table-wrap">
        <table class="io-table">
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Type</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="input in fn.inputs || []" :key="input.name">
              <td class="io-table__name alr-mono" :class="{ 'is-var': input.isVar }">
                <span v-if="input.isVar" class="alr-chip alr-tone-amber io-var">var</span>{{ input.name }}
              </td>
              <td class="io-table__type alr-mono">{{ input.type }}</td>
              <td class="io-table__note">{{ input.note || '' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div>
      <h4 class="alr-section-label">Output / Return</h4>
      <div class="io-outputs">
        <div v-for="output in fn.outputs || []" :key="output.name" class="io-output alr-soft alr-tone-emerald">
          <div class="io-output__head alr-mono">
            <span class="io-output__name">{{ output.name }}</span>
            <span>{{ output.type }}</span>
          </div>
          <div class="io-output__note">{{ output.note || '' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    fn: { type: Object, required: true },
  })

  const DEFAULT_COMMIT_MESSAGE = 'Hàm có gọi Commit() — có thể phá vỡ rollback transaction khi phát sinh lỗi.'
  const NEGATED_OR_DEFERRED_COMMIT = /\b(?:no|not|without|never|non|không|khong)\b.*\bcommit\b|\bdeferred\b/i

  function stripAlCommentsAndStrings (code) {
    return String(code || '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/'(?:''|[^'\n])*'/g, "''")
  }

  const commitInfo = computed(() => {
    const fn = props.fn
    if (!fn || fn.hasCommit === false) return { detected: false, message: '' }

    if (fn.hasCommit === true) {
      return { detected: true, message: fn.commitWarning || DEFAULT_COMMIT_MESSAGE }
    }

    const cleanCode = stripAlCommentsAndStrings(fn.alCode)
    if (/\bcommit\s*(?:\(\s*\)|;)/i.test(cleanCode)) {
      return { detected: true, message: fn.commitWarning || DEFAULT_COMMIT_MESSAGE }
    }

    const commitEffect = (fn.sideEffects || []).find(effect => {
      const text = String(effect || '')
      return /\bcommit\b/i.test(text) && !NEGATED_OR_DEFERRED_COMMIT.test(text)
    })
    if (commitEffect) {
      return { detected: true, message: fn.commitWarning || commitEffect }
    }

    return { detected: false, message: '' }
  })
</script>

<style scoped>
.io-contract {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.io-commit-warning {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 12%, var(--bg-card));
  border: 1px solid color-mix(in srgb, var(--alr-rose) 55%, transparent);
}

.io-commit-warning__icon {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--alr-rose);
}

.io-commit-warning__body {
  min-width: 0;
}

.io-commit-warning__title {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.io-commit-warning__text {
  margin-top: 2px;
  font-size: 0.72rem;
  line-height: 1.45;
  color: var(--text-primary);
}

.io-table-wrap {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.io-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.io-table th {
  padding: 8px 12px;
  font-size: 0.7rem;
  font-weight: 500;
  text-align: left;
  color: var(--text-muted);
  background-color: var(--bg-subtle);
}

.io-table td {
  padding: 8px 12px;
  border-top: 1px solid var(--border-color);
  vertical-align: top;
}

.io-table__name {
  font-weight: 600;
  white-space: nowrap;
}

.io-table__name.is-var {
  color: var(--alr-amber-strong);
}

.io-var {
  margin-right: 4px;
}

.io-table__type {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.io-table__note {
  color: var(--text-muted);
}

.io-outputs {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.io-output {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
}

.io-output__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.7rem;
  color: var(--alr-emerald-strong);
}

.io-output__name {
  font-size: 0.75rem;
  font-weight: 600;
}

.io-output__note {
  margin-top: 4px;
  font-size: 0.7rem;
  color: var(--text-secondary);
}
</style>
