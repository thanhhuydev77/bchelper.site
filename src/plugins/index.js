import { notify } from '@/composables/useToast'
import router from '@/router'
import vuetify from './vuetify'

export function registerPlugins (app) {
  app
    .use(vuetify)
    .use(router)

  app.config.globalProperties.$notify = notify
}
