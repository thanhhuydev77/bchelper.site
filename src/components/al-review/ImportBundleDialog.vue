<!--
  Import / export dialog for the review bundle (4 top-level keys, partial import allowed).
  Talks to the store directly because everything it does is bundle I/O.
-->
<template>
  <v-dialog
    v-model="open"
    content-class="alr-scope"
    max-width="860"
    scrollable
  >
    <v-card class="import-card">
      <header class="import-card__header">
        <div>
          <h3 class="import-card__title">Import Review JSON (Unified Bundle)</h3>
          <p class="import-card__subtitle">
            Import <strong>all {{ BUNDLE_KEYS.length }} keys</strong> or only <strong>1–2 keys</strong> to update partially:
            <template v-for="(item, i) in BUNDLE_KEYS" :key="item.key">
              <code class="alr-mono" :class="`alr-tone-${item.tone} key-name`">{{ item.key }}</code>{{ i < BUNDLE_KEYS.length - 1 ? ', ' : '' }}
            </template>
          </p>
        </div>
        <v-btn aria-label="Close" icon="mdi-close" size="small" variant="text" @click="open = false" />
      </header>

      <v-card-text class="import-card__body">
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
          rows="15"
          spellcheck="false"
          @input="error = ''"
        />

        <v-alert v-if="error" class="mt-3" density="compact" type="error">{{ error }}</v-alert>
      </v-card-text>

      <footer class="import-card__footer">
        <v-btn size="small" variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" size="small" variant="flat" @click="apply">Apply &amp; Refresh View</v-btn>
      </footer>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { useAlReviewStore } from '@/composables/useAlReviewStore'
  import { useClipboardCopy } from '@/composables/useClipboard'
  import { notify } from '@/composables/useToast'
  import { BUNDLE_KEYS, DOWNLOAD_NAMES } from '@/utils/alReview/constants'
  import { buildJsonGuideMarkdown } from '@/utils/alReview/jsonGuide'
  import { detectBundleKeys } from '@/utils/alReview/validators'
  import { downloadTextFile } from '@/utils/download'

  const open = defineModel({ type: Boolean, default: false })

  const store = useAlReviewStore()
  const { copyToClipboard } = useClipboardCopy()

  const fileInput = ref(null)
  const jsonText = ref('')
  const error = ref('')

  const detectedKeys = computed(() => detectBundleKeys(jsonText.value))

  const toJson = value => JSON.stringify(value, null, 2)
  const JSON_MIME = 'application/json;charset=utf-8'

  // Each time the dialog opens, start from what is currently displayed.
  watch(open, isOpen => {
    if (!isOpen) return
    jsonText.value = toJson(store.getCurrentBundle())
    error.value = ''
  })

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
    jsonText.value = toJson(store.getDefaultBundle())
    error.value = ''
    notify({ text: 'Default loaded (click Apply to save)', type: 'info' })
  }

  function apply () {
    let parsed
    try {
      parsed = JSON.parse(jsonText.value)
    } catch (error_) {
      error.value = `Invalid JSON syntax: ${error_.message}`
      return
    }

    const result = store.importBundle(parsed)
    if (!result.ok) {
      error.value = result.error
      return
    }
    open.value = false
    notify({ title: 'Review updated', text: `Updated: ${result.keys.join(', ')}`, type: 'success' })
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
  margin: 2px 0 0;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.key-name {
  color: var(--tone-strong);
}

.import-card__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px !important;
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
