<!-- Step 4 · Input parameters, outputs and side-effects of one function. -->
<template>
  <div class="io-contract">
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

    <div>
      <h4 class="alr-section-label">Side-Effects &amp; Data Safety</h4>
      <ul class="io-effects">
        <li v-for="effect in fn.sideEffects || []" :key="effect">
          <span class="io-effects__bullet">•</span>
          <span>{{ effect }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
  defineProps({
    fn: { type: Object, required: true },
  })
</script>

<style scoped>
.io-contract {
  display: flex;
  flex-direction: column;
  gap: 16px;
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

.io-effects {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.75rem;
}

.io-effects li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.io-effects__bullet {
  font-weight: 700;
  color: var(--alr-sky);
}
</style>
