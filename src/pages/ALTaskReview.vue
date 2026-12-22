<!--
  AL Task Review Studio — review an AL change in 5 steps:
  1 business flow · 2 scope mindmap · 3 sequence · 4 input/output · 5 code flow.

  This page only composes the step components and wires them to the store.
  See src/components/al-review/README.md for the structure.
-->
<template>
  <div class="al-review-page app-shell-container alr-scope">
    <header class="page-header">
      <div>
        <v-btn
          class="mb-2 px-1"
          color="primary"
          prepend-icon="mdi-arrow-left"
          size="small"
          to="/"
          variant="text"
        >
          Home
        </v-btn>
        <div class="page-header__title-row">
          <span class="page-header__icon">
            <v-icon size="22">mdi-sitemap-outline</v-icon>
          </span>
          <div>
            <h1>AL Task Review</h1>
          </div>
        </div>
      </div>

      <div class="page-header__actions">
        <div aria-label="Review progress" class="progress-pill">
          <span class="alr-muted">Progress:</span>
          <strong>{{ progress.done }}/{{ progress.total }}</strong>
          <v-progress-linear
            class="progress-pill__bar"
            color="success"
            height="6"
            :model-value="progress.percent"
            rounded
          />
        </div>
        <span
          aria-label="Review outcome"
          class="alr-chip outcome-pill"
          :class="`alr-tone-${outcomeMeta.tone}`"
        >
          <v-icon size="13">{{ outcomeMeta.icon }}</v-icon>
          {{ outcomeMeta.label }}
        </span>
        <v-btn color="primary" prepend-icon="mdi-upload" size="small" variant="tonal" @click="importOpen = true">
          Import JSON
        </v-btn>
      </div>
    </header>

    <v-alert
      v-if="state.storageWarning"
      class="mb-4"
      density="compact"
      type="warning"
      variant="tonal"
    >
      <div class="storage-alert-row">
        <span>{{ state.storageWarning }}</span>
        <v-btn size="x-small" variant="outlined" @click="downloadCurrent">
          Download Current JSON
        </v-btn>
      </div>
    </v-alert>

    <div class="review-steps">
      <TaskBanner
        :checked="state.checkedSteps"
        :evidence-url="state.evidenceUrl"
        :findings="state.findings"
        :identity="state.identity"
        :outcome="state.outcome"
        :task="state.task"
        @set-evidence-url="setEvidenceUrl"
        @set-findings="setFindings"
        @set-outcome="setOutcome"
        @toggle="toggleChecked"
      />

      <BusinessFlowDiagram :collapsed="Boolean(state.checkedSteps.s1)" :data="state.business" />

      <ScopeMindmapDiagram
        :collapsed="Boolean(state.checkedSteps.s0)"
        :data="state.scope"
        @open-item="openScopeItem"
      />

      <SequenceDiagram
        :active-flow="activeFlow"
        :flows="state.flows"
        :functions="state.functions"
        :selected-fn-id="selectedFnId"
        @open-fn="openFnFromSequence"
        @select-flow="setActiveFlow"
      />

      <KindLegend />
    </div>

    <InspectorDrawer
      :functions="state.functions"
      :stack="state.fnStack"
      @back="goBack"
      @close="closeInspector"
      @navigate="openFunction"
    />

    <ScopeCodeDrawer :item="selectedScopeItem" @close="selectedScopeItem = null" />

    <FnTooltip />

    <ImportBundleDialog v-model="importOpen" />
  </div>
</template>

<script setup>
  import { onBeforeUnmount, ref, watch } from 'vue'
  import BusinessFlowDiagram from '@/components/al-review/BusinessFlowDiagram.vue'
  import FnTooltip from '@/components/al-review/FnTooltip.vue'
  import ImportBundleDialog from '@/components/al-review/ImportBundleDialog.vue'
  import InspectorDrawer from '@/components/al-review/InspectorDrawer.vue'
  import KindLegend from '@/components/al-review/KindLegend.vue'
  import ScopeCodeDrawer from '@/components/al-review/ScopeCodeDrawer.vue'
  import ScopeMindmapDiagram from '@/components/al-review/ScopeMindmapDiagram.vue'
  import SequenceDiagram from '@/components/al-review/SequenceDiagram.vue'
  import TaskBanner from '@/components/al-review/TaskBanner.vue'
  import { useAlReviewStore } from '@/composables/useAlReviewStore'
  import { useFnTooltip } from '@/composables/useFnTooltip'
  import { notify } from '@/composables/useToast'
  import { DOWNLOAD_NAMES } from '@/utils/alReview/constants'
  import { downloadTextFile } from '@/utils/download'
  import '@/styles/al-review.scss'

  const {
    state,
    activeFlow,
    selectedFnId,
    progress,
    outcomeMeta,
    toggleChecked,
    setOutcome,
    setFindings,
    setEvidenceUrl,
    setActiveFlow,
    openFunction,
    goBack,
    closeInspector,
    getCurrentBundle,
  } = useAlReviewStore()

  const importOpen = ref(false)
  const selectedScopeItem = ref(null)

  function openScopeItem (item) {
    closeInspector()
    selectedScopeItem.value = item
  }

  function openFnFromSequence (id) {
    selectedScopeItem.value = null
    openFunction(id, { reset: true })
  }

  function downloadCurrent () {
    downloadTextFile(DOWNLOAD_NAMES.current, JSON.stringify(getCurrentBundle(), null, 2), 'application/json;charset=utf-8')
    notify({ text: `Downloaded ${DOWNLOAD_NAMES.current}`, type: 'success' })
  }

  watch([() => state.scope, () => state.sessionNonce], () => {
    selectedScopeItem.value = null
  })

  // The store is a singleton: don't leave the inspector, scope drawer, or tooltip open when navigating away.
  const tooltip = useFnTooltip()
  onBeforeUnmount(() => {
    closeInspector()
    selectedScopeItem.value = null
    tooltip.hide()
  })
</script>

<style scoped>
.al-review-page {
  padding-top: 24px;
  padding-bottom: 64px;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.page-header__title-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.page-header__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  color: var(--brand-primary);
  background-color: var(--brand-soft);
  border: 1px solid var(--border-color);
}

.page-header h1 {
  margin: 0;
  font-size: clamp(1.4rem, 2.4vw, 1.85rem);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.25;
  color: var(--text-primary);
}

.page-header__subtitle {
  margin: 4px 0 0;
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.page-header__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.progress-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.75rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.progress-pill strong {
  color: var(--alr-emerald-strong);
}

.progress-pill__bar {
  width: 56px;
}

.outcome-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
}

.storage-alert-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.review-steps {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
</style>
