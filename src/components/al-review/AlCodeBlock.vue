<!-- Highlighted AL snippet with a copy button. -->
<template>
  <div>
    <div class="al-code-head">
      <h4 class="alr-section-label">{{ title }}</h4>
      <v-btn prepend-icon="mdi-content-copy" size="x-small" variant="outlined" @click="copy">
        Copy AL
      </v-btn>
    </div>
    <!-- highlightCode escapes the source before wrapping tokens in spans. -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <pre class="alr-code"><code v-html="highlighted" /></pre>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useClipboardCopy } from '@/composables/useClipboard'
  import { notify } from '@/composables/useToast'
  import { highlightCode } from '@/utils/alHighlighter'

  const props = defineProps({
    code: { type: String, default: '' },
    title: { type: String, default: 'AL Code Snippet' },
  })

  const { copyToClipboard } = useClipboardCopy()

  const highlighted = computed(() => highlightCode(props.code, 'al'))

  async function copy () {
    const result = await copyToClipboard(props.code)
    notify({ text: result.message, type: result.success ? 'success' : 'error' })
  }
</script>

<style scoped>
.al-code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.al-code-head .alr-section-label {
  margin: 0;
}
</style>
