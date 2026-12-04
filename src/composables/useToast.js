import { reactive } from 'vue'

export const toastState = reactive({
  show: false,
  title: '',
  text: '',
  color: 'success',
  icon: 'mdi-check-circle-outline',
})

const TYPE_MAP = {
  success: { color: 'success', icon: 'mdi-check-circle-outline' },
  error: { color: 'error', icon: 'mdi-alert-circle-outline' },
  warning: { color: 'warning', icon: 'mdi-alert-outline' },
  info: { color: 'info', icon: 'mdi-information-outline' },
}

export function notify ({ title = '', text = '', type = 'info' } = {}) {
  const meta = TYPE_MAP[type] || TYPE_MAP.info
  toastState.title = title
  toastState.text = text
  toastState.color = meta.color
  toastState.icon = meta.icon
  toastState.show = false
  requestAnimationFrame(() => {
    toastState.show = true
  })
}
