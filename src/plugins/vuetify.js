/**
 * plugins/vuetify.js
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Composables
import { createVuetify } from 'vuetify'
// Styles
import '@mdi/font/css/materialdesignicons.css'

import 'vuetify/styles'

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          primary: '#0078D4',
          secondary: '#475569',
          accent: '#0EA5E9',
          error: '#DC2626',
          info: '#0284C7',
          success: '#059669',
          warning: '#D97706',
          background: '#F8FAFC',
          surface: '#FFFFFF',
        },
      },
      dark: {
        dark: true,
        colors: {
          primary: '#38BDF8',
          secondary: '#94A3B8',
          accent: '#0EA5E9',
          error: '#F87171',
          info: '#38BDF8',
          success: '#34D399',
          warning: '#FBBF24',
          background: '#0B1120',
          surface: '#151E31',
        },
      },
    },
  },
  defaults: {
    VTextField: {
      variant: 'outlined',
      density: 'comfortable',
      color: 'primary',
      rounded: 'lg',
    },
    VSelect: {
      variant: 'outlined',
      density: 'comfortable',
      color: 'primary',
      rounded: 'lg',
    },
    VBtn: {
      rounded: 'lg',
    },
    VCard: {
      rounded: 'xl',
    },
    VAlert: {
      variant: 'tonal',
      rounded: 'lg',
    },
  },
})
