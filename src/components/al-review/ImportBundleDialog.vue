<!--
  Import / export dialog for the review bundle (4 top-level keys).
  Supports two explicit modes:
  - Open task: requires all 4 keys, isolates checklist & outcome by taskId + revision.
  - Update current task: accepts 1–4 keys, validates matching identity, previews kept vs updated sections.
-->
<template>
  <v-dialog
    v-model="open"
    content-class="alr-scope"
    max-width="900"
    scrollable
  >
    <v-card class="import-card">
      <header class="import-card__header">
        <div>
          <h3 class="import-card__title">Import Review JSON (Unified Bundle)</h3>
          <p class="import-card__subtitle">
            Current session:
            <code class="alr-mono id-chip">{{ store.state.identity.taskId }}</code>
            <span class="alr-muted">@</span>
            <code class="alr-mono id-chip">{{ store.state.identity.revision }}</code>
            <span v-if="store.state.identity.isLocal" class="local-tag">(local)</span>
          </p>
        </div>
        <v-btn aria-label="Close" icon="mdi-close" size="small" variant="text" @click="open = false" />
      </header>

      <v-card-text class="import-card__body">
        <div class="import-mode-row">
          <div aria-label="Import mode" class="alr-seg alr-tone-indigo" role="tablist">
            <button
              :aria-selected="String(mode === 'open')"
              class="alr-seg__btn"
              :class="{ 'is-active': mode === 'open' }"
              role="tab"
              type="button"
              @click="setMode('open')"
            >
              Open task (4 keys)
            </button>
            <button
              :aria-selected="String(mode === 'update')"
              class="alr-seg__btn"
              :class="{ 'is-active': mode === 'update' }"
              role="tab"
              type="button"
              @click="setMode('update')"
            >
              Update current task (1–4 keys)
            </button>
          </div>
          <span class="import-mode-hint alr-muted">
            {{ mode === 'open'
              ? 'Mở task/revision mới với checklist 0/5 và Pending.'
              : 'Ghép 1–4 phần vào task đang mở; phải khớp taskId & revision nếu có.' }}
          </span>
        </div>

        <div class="import-toolbar">
          <div class="import-toolbar__group">
            <v-btn prepend-icon="mdi-file-upload-outline" size="small" variant="outlined" @click="fileInput.click()">
              Choose .json file
            </v-btn>
            <input
              ref="fileInput"
              accept=".json,application/json"
              class="d-none"
              type="file"
              @change="onFileSelected"
            >
            <v-btn size="small" variant="outlined" @click="copyTemplate">Copy Template JSON</v-btn>
            <v-btn color="warning" size="small" variant="tonal" @click="downloadTemplate">Download Template JSON</v-btn>
            <v-btn size="small" variant="outlined" @click="downloadCurrent">Download Current JSON</v-btn>
            <v-btn color="success" size="small" variant="tonal" @click="copyGuide">Copy Guide</v-btn>
            <v-btn color="success" size="small" variant="tonal" @click="downloadGuide">Download Guide (.md)</v-btn>
          </div>
          <v-btn color="error" size="small" variant="text" @click="resetToDefault">Reset Default</v-btn>
        </div>

        <div class="detected-keys">
          <span class="alr-muted">Detected keys:</span>
          <span
            v-for="item in BUNDLE_KEYS"
            :key="item.key"
            class="detected-key alr-mono"
            :class="detectedKeys.includes(item.key) ? `is-on alr-tone-${item.tone}` : 'is-off'"
          >
            {{ detectedKeys.includes(item.key) ? '✓ ' : '' }}{{ item.key }}
          </span>
        </div>

        <textarea
          v-model="jsonText"
          aria-label="Review bundle JSON"
          class="json-input alr-mono"
          rows="13"
          spellcheck="false"
          @input="error = ''"
        />

        <!-- Live preview before Apply -->
        <div v-if="livePreview" class="preview-box" :class="livePreview.ok ? 'is-ok' : 'is-err'">
          <template v-if="livePreview.ok">
            <div class="preview-box__head">
              <strong>Preview ({{ mode === 'open' ? 'Open task' : 'Update current task' }})</strong>
              <span class="preview-box__id alr-mono">
                {{ livePreview.nextIdentity.taskId }} @ {{ livePreview.nextIdentity.revision }}
                <span v-if="livePreview.nextIdentity.isLocal" class="local-tag">(local)</span>
              </span>
            </div>

            <div class="preview-sections">
              <span
                v-for="item in BUNDLE_KEYS"
                :key="item.key"
                class="preview-chip alr-mono"
                :class="sectionStatusClass(item.key)"
              >
                {{ item.key }}: {{ sectionStatusLabel(item.key) }}
              </span>
            </div>

            <div class="preview-impact">
              <template v-if="livePreview.isNewSession">
                Phiên review mới: đặt lại checklist <strong>0/5</strong>, kết luận <strong>Pending</strong>, xoá findings/evidence cũ và đóng Inspector/Scope drawer.
              </template>
              <template v-else-if="livePreview.changedKeys.length === 0">
                Nội dung giống hệt bản đang mở: <strong>giữ nguyên</strong> checklist và kết luận hiện tại.
              </template>
              <template v-else>
                <span v-if="livePreview.invalidatedSteps.length">
                  Bỏ tick: <strong>{{ invalidatedStepLabels }}</strong>.
                </span>
                <span v-if="livePreview.resetsReview">
                  Đưa kết luận về <strong>Pending</strong>.
                </span>
                <span v-else>
                  Giữ nguyên checklist và kết luận hiện tại.
                </span>
              </template>
            </div>
          </template>

          <template v-else>
            <div class="preview-box__err-row">
              <span class="preview-box__err-text">{{ livePreview.error }}</span>
              <v-btn
                v-if="livePreview.canSwitchToUpdate"
                color="primary"
                size="x-small"
                variant="tonal"
                @click="setMode('update')"
              >
                Switch to Update current task
              </v-btn>
            </div>
          </template>
        </div>

        <v-alert v-if="error && (!livePreview || livePreview.ok)" density="compact" type="error">{{ error }}</v-alert>
      </v-card-text>

      <footer class="import-card__footer">
        <v-btn size="small" variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn
          color="primary"
          :disabled="Boolean(jsonText.trim() && livePreview && !livePreview.ok)"
          size="small"
          variant="flat"
          @click="apply"
        >
          {{ mode === 'open' ? 'Open task & Apply' : 'Update current task' }}
        </v-btn>
      </footer>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { useAlReviewStore } from '@/composables/useAlReviewStore'
  import { useClipboardCopy } from '@/composables/useClipboard'
  import { notify } from '@/composables/useToast'
  import { BUNDLE_KEYS, CHECKLIST_ITEMS, DOWNLOAD_NAMES } from '@/utils/alReview/constants'
  import { buildJsonGuideMarkdown } from '@/utils/alReview/jsonGuide'
  import { detectBundleKeys } from '@/utils/alReview/validators'
  import { downloadTextFile } from '@/utils/download'

  const open = defineModel({ type: Boolean, default: false })

  const store = useAlReviewStore()
  const { copyToClipboard } = useClipboardCopy()

  const fileInput = ref(null)
  const jsonText = ref('')
  const mode = ref('open')
  const error = ref('')

  const detectedKeys = computed(() => detectBundleKeys(jsonText.value))

  const parsedPayload = computed(() => {
    const raw = jsonText.value.trim()
    if (!raw) return { ok: false, empty: true, error: '' }
    try {
      return { ok: true, value: JSON.parse(raw) }
    } catch (error_) {
      return { ok: false, empty: false, error: `Invalid JSON syntax: ${error_.message}` }
    }
  })

  const livePreview = computed(() => {
    if (!parsedPayload.value.ok) {
      if (parsedPayload.value.empty) return null
      return { ok: false, error: parsedPayload.value.error, canSwitchToUpdate: false }
    }
    return store.previewImport(parsedPayload.value.value, mode.value)
  })

  const invalidatedStepLabels = computed(() => {
    const ids = new Set(livePreview.value?.invalidatedSteps || [])
    return CHECKLIST_ITEMS.filter(item => ids.has(item.id)).map(item => item.label).join(', ')
  })

  const toJson = value => JSON.stringify(value, null, 2)
  const JSON_MIME = 'application/json;charset=utf-8'

  // Each time the dialog opens, start from what is currently displayed in Open task mode.
  watch(open, isOpen => {
    if (!isOpen) return
    jsonText.value = toJson(store.getCurrentBundle())
    mode.value = 'open'
    error.value = ''
  })

  function setMode (nextMode) {
    mode.value = nextMode
    error.value = ''
  }

  function sectionStatusLabel (key) {
    const p = livePreview.value
    if (!p?.ok) return '—'
    if (p.keys.includes(key)) {
      return p.changedKeys.includes(key) ? 'Update' : 'Unchanged'
    }
    return 'Keep current'
  }

  function sectionStatusClass (key) {
    const p = livePreview.value
    if (!p?.ok) return ''
    if (p.keys.includes(key)) {
      return p.changedKeys.includes(key) ? 'is-update' : 'is-same'
    }
    return 'is-keep'
  }

  function onFileSelected (event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      jsonText.value = String(reader.result || '')
      error.value = ''
      notify({ text: `Loaded ${file.name}`, type: 'info' })
    })
    reader.readAsText(file)
    event.target.value = ''
  }

  async function copyAndNotify (text, successText) {
    const result = await copyToClipboard(text)
    notify({ text: result.success ? successText : result.message, type: result.success ? 'success' : 'error' })
  }

  function copyTemplate () {
    copyAndNotify(toJson(store.getDefaultBundle()), `Copied ${BUNDLE_KEYS.length}-key template JSON`)
  }

  function copyGuide () {
    copyAndNotify(buildJsonGuideMarkdown(store.getDefaultBundle()), 'Copied Markdown guide')
  }

  function downloadTemplate () {
    downloadTextFile(DOWNLOAD_NAMES.template, toJson(store.getDefaultBundle()), JSON_MIME)
    notify({ text: `Downloaded ${DOWNLOAD_NAMES.template}`, type: 'success' })
  }

  function downloadCurrent () {
    downloadTextFile(DOWNLOAD_NAMES.current, toJson(store.getCurrentBundle()), JSON_MIME)
    notify({ text: `Downloaded ${DOWNLOAD_NAMES.current}`, type: 'success' })
  }

  function downloadGuide () {
    downloadTextFile(DOWNLOAD_NAMES.guide, buildJsonGuideMarkdown(store.getDefaultBundle()), 'text/markdown;charset=utf-8')
    notify({ text: `Downloaded ${DOWNLOAD_NAMES.guide}`, type: 'success' })
  }

  function resetToDefault () {
    const res = store.resetToDefault()
    open.value = false
    notify({
      title: 'Reset to default sample',
      text: res.ok ? 'Started fresh review session (0/5 · Pending).' : res.error,
      type: res.ok ? 'info' : 'warning',
    })
  }

  function apply () {
    if (!parsedPayload.value.ok) {
      error.value = parsedPayload.value.error || 'Please paste or choose a JSON file.'
      return
    }

    const result = store.importBundle(parsedPayload.value.value, { mode: mode.value })
    if (!result.ok) {
      error.value = result.error
      return
    }

    open.value = false
    if (!result.storageOk) {
      notify({ title: 'Applied (in memory only)', text: result.storageWarning, type: 'warning' })
      return
    }
    if (result.isNewSession) {
      notify({ title: 'Opened task', text: 'Started fresh review session (0/5 · Pending).', type: 'success' })
    } else if (result.changedKeys.length === 0) {
      notify({ title: 'No changes', text: 'Kept existing checklist and review outcome.', type: 'info' })
    } else {
      notify({ title: 'Task updated', text: `Changed: ${result.changedKeys.join(', ')}`, type: 'success' })
    }
  }
</script>

<style scoped>
.import-card {
  color: var(--text-primary);
  background-color: var(--bg-card) !important;
  border: 1px solid var(--border-color);
}

.import-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border-color);
}

.import-card__title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
}

.import-card__subtitle {
  margin: 3px 0 0;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.id-chip {
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 0.66rem;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.local-tag {
  margin-left: 4px;
  font-size: 0.65rem;
  color: var(--alr-amber-strong);
}

.import-card__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px !important;
}

.import-mode-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.import-mode-hint {
  font-size: 0.7rem;
}

.import-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.import-toolbar__group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.detected-keys {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 0.66rem;
}

.detected-key {
  padding: 1px 8px;
  border-radius: 999px;
  border: 1px solid var(--border-color);
}

.detected-key.is-off {
  color: var(--text-muted);
  opacity: 0.5;
}

.detected-key.is-on {
  font-weight: 600;
  color: var(--tone-strong);
  background-color: color-mix(in srgb, var(--tone) 15%, transparent);
  border-color: color-mix(in srgb, var(--tone) 30%, transparent);
}

.json-input {
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  font-size: 0.7rem;
  line-height: 1.6;
  resize: vertical;
  color: var(--text-primary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.json-input:focus {
  outline: none;
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.preview-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.72rem;
  border: 1px solid var(--border-color);
}

.preview-box.is-ok {
  background-color: var(--bg-subtle);
}

.preview-box.is-err {
  color: var(--alr-rose-strong);
  background-color: color-mix(in srgb, var(--alr-rose) 10%, var(--bg-card));
  border-color: color-mix(in srgb, var(--alr-rose) 45%, transparent);
}

.preview-box__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.preview-box__id {
  font-size: 0.68rem;
  color: var(--text-secondary);
}

.preview-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preview-chip {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.65rem;
  font-weight: 600;
  border: 1px solid var(--border-color);
}

.preview-chip.is-update {
  color: var(--alr-amber-strong);
  background-color: color-mix(in srgb, var(--alr-amber) 14%, transparent);
  border-color: color-mix(in srgb, var(--alr-amber) 40%, transparent);
}

.preview-chip.is-same {
  color: var(--alr-emerald-strong);
  background-color: color-mix(in srgb, var(--alr-emerald) 12%, transparent);
  border-color: color-mix(in srgb, var(--alr-emerald) 35%, transparent);
}

.preview-chip.is-keep {
  color: var(--text-muted);
  background-color: var(--bg-card);
}

.preview-impact {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.preview-box__err-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.preview-box__err-text {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  overflow-wrap: anywhere;
}

.import-card__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  background-color: var(--bg-subtle);
  border-top: 1px solid var(--border-color);
}
</style>
