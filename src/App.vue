<template>
  <v-app id="inspire" class="app-layout">
    <header class="top-navbar">
      <div class="app-shell-container navbar-inner">
        <router-link class="brand-link" to="/">
          <img alt="BC Helper" class="navbar-logo" src="/bclogo.svg">
          <span class="brand-name">BC Helper</span>
          <span class="brand-badge">D365</span>
        </router-link>

        <nav aria-label="Primary navigation" class="navbar-links">
          <router-link
            class="nav-item"
            :class="{ 'is-active': isScriptsActive }"
            to="/"
          >
            <v-icon class="nav-item-icon" size="18">mdi-console</v-icon>
            <span>PS Scripts</span>
          </router-link>
          <router-link
            class="nav-item"
            :class="{ 'is-active': isBlogActive }"
            to="/blog"
          >
            <v-icon class="nav-item-icon" size="18">mdi-book-open-variant-outline</v-icon>
            <span>Blog</span>
          </router-link>
          <router-link
            class="nav-item"
            :class="{ 'is-active': isAlReviewActive }"
            to="/ALTaskReview"
          >
            <v-icon class="nav-item-icon" size="18">mdi-sitemap-outline</v-icon>
            <span>AL Review</span>
          </router-link>
          <router-link
            class="nav-item"
            :class="{ 'is-active': isAboutActive }"
            to="/about"
          >
            <v-icon class="nav-item-icon" size="18">mdi-account-outline</v-icon>
            <span>About</span>
          </router-link>
        </nav>

        <div class="navbar-actions">
          <v-btn
            aria-label="Toggle color theme"
            class="theme-toggle-btn"
            icon
            size="small"
            variant="text"
            @click="toggleTheme"
          >
            <v-icon size="20">
              {{ isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}
            </v-icon>
            <v-tooltip activator="parent" location="bottom">
              {{ isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode' }}
            </v-tooltip>
          </v-btn>
        </div>
      </div>
    </header>

    <v-main class="app-main">
      <router-view />
    </v-main>

    <AppFooter />

    <v-btn
      v-if="showBackToTop"
      aria-label="Back to top"
      class="fab-top"
      color="primary"
      elevation="4"
      icon
      size="small"
      @click="scrollToTop"
    >
      <v-icon size="20">mdi-arrow-up</v-icon>
      <v-tooltip activator="parent" location="start">
        Back to top
      </v-tooltip>
    </v-btn>

    <v-snackbar
      v-model="toastState.show"
      :color="toastState.color"
      location="bottom right"
      rounded="lg"
      :timeout="2800"
      variant="elevated"
    >
      <div class="d-flex align-center ga-2">
        <v-icon :icon="toastState.icon" size="20" />
        <div>
          <div v-if="toastState.title" class="font-weight-semibold text-body-2">
            {{ toastState.title }}
          </div>
          <div class="text-caption">{{ toastState.text }}</div>
        </div>
      </div>
      <template #actions>
        <v-btn
          aria-label="Close notification"
          icon="mdi-close"
          size="x-small"
          variant="text"
          @click="toastState.show = false"
        />
      </template>
    </v-snackbar>
  </v-app>
  <SpeedInsights v-if="enableSpeedInsights" />
</template>

<script>
  import { SpeedInsights } from '@vercel/speed-insights/vue'
  import AppFooter from '@/components/AppFooter.vue'
  import { toastState } from '@/composables/useToast'

  const THEME_STORAGE_KEY = 'bchelper-theme'

  export default {
    components: {
      AppFooter,
      SpeedInsights,
    },
    data () {
      return {
        isDark: false,
        showBackToTop: false,
        enableSpeedInsights: import.meta.env.MODE !== 'github-pages',
        toastState,
        mediaQuery: null,
      }
    },
    computed: {
      isScriptsActive () {
        return this.$route.name === 'home-generator' || this.$route.path.startsWith('/BC')
      },
      isBlogActive () {
        return this.$route.name === 'home-blog' || this.$route.path.startsWith('/blog')
      },
      isAlReviewActive () {
        return this.$route.name === 'ALTaskReview'
      },
      isAboutActive () {
        return this.$route.name === 'home-about'
      },
    },
    mounted () {
      this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
      const prefersDark = savedTheme ? savedTheme === 'dark' : this.mediaQuery.matches
      this.applyTheme(prefersDark)

      this.mediaQuery.addEventListener('change', this.handleSystemThemeChange)
      window.addEventListener('scroll', this.handleScroll, { passive: true })
    },
    beforeUnmount () {
      this.mediaQuery?.removeEventListener('change', this.handleSystemThemeChange)
      window.removeEventListener('scroll', this.handleScroll)
    },
    methods: {
      applyTheme (dark) {
        this.isDark = dark
        this.$vuetify.theme.global.name = dark ? 'dark' : 'light'
        document.documentElement.classList.toggle('dark-mode', dark)
      },
      toggleTheme () {
        const nextDark = !this.isDark
        localStorage.setItem(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light')
        this.applyTheme(nextDark)
      },
      handleSystemThemeChange (event) {
        if (!localStorage.getItem(THEME_STORAGE_KEY)) {
          this.applyTheme(event.matches)
        }
      },
      handleScroll () {
        this.showBackToTop = window.scrollY > 400
      },
      scrollToTop () {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    },
  }
</script>

<style scoped>
.app-layout :deep(.v-application__wrap) {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1 0 auto;
}

.top-navbar {
  position: sticky;
  top: 0;
  z-index: 900;
  height: 64px;
  background-color: var(--navbar-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-color);
}

.navbar-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text-primary);
  flex-shrink: 0;
}

.navbar-logo {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.brand-name {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.brand-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 6px;
  background-color: var(--brand-soft);
  color: var(--brand-primary);
  border: 1px solid var(--border-color);
}

.navbar-links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-decoration: none;
  transition: color 0.18s ease, background-color 0.18s ease;
  white-space: nowrap;
}

.nav-item:hover {
  color: var(--text-primary);
  background-color: var(--bg-hover);
}

.nav-item.is-active {
  color: var(--brand-primary);
  background-color: var(--brand-soft);
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.theme-toggle-btn {
  color: var(--text-secondary) !important;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
}

.theme-toggle-btn:hover {
  color: var(--text-primary) !important;
  border-color: var(--border-hover);
}

.fab-top {
  position: fixed !important;
  bottom: 24px !important;
  right: 24px !important;
  z-index: 950;
}

@media (max-width: 600px) {
  .brand-badge {
    display: none;
  }

  .navbar-inner {
    gap: 8px;
  }

  .nav-item {
    padding: 6px 8px;
    font-size: 0.8rem;
    gap: 4px;
  }

  .nav-item-icon {
    display: none;
  }

  .fab-top {
    bottom: 16px !important;
    right: 16px !important;
  }
}

/* Small phones: keep the 4 menu items on one line. */
@media (max-width: 480px) {
  .brand-name {
    display: none;
  }

  .navbar-links {
    gap: 2px;
  }

  .nav-item {
    padding: 6px;
    font-size: 0.75rem;
  }
}

@media (max-width: 360px) {
  .navbar-inner {
    gap: 4px;
  }

  .nav-item {
    padding: 6px 4px;
    font-size: 0.7rem;
  }
}
</style>
