<template>
  <div class="home-container">
    <!-- Compact Hero Section -->
    <section class="hero-section">
      <div class="hero-grid-bg" aria-hidden="true" />
      <div class="app-shell-container hero-inner">
        <div class="hero-eyebrow">
          <v-icon size="15">mdi-cube-outline</v-icon>
          <span>Microsoft Dynamics 365 Business Central</span>
        </div>

        <div class="hero-title-row">
          <img alt="BC Logo" class="bc-logo" src="/bclogo.svg">
          <h1 class="hero-title">Alex &amp; BC Helper</h1>
        </div>

        <p class="hero-subtitle">
          PowerShell script generators and practical AL solutions for Business Central
          on-premise, Docker, and cloud developers.
        </p>

        <div class="hero-stats">
          <span class="stat-pill">
            <v-icon color="primary" size="16">mdi-console</v-icon>
            10 Script Generators
          </span>
          <span class="stat-pill">
            <v-icon color="primary" size="16">mdi-file-document-multiple-outline</v-icon>
            {{ blogCount }} Technical Articles
          </span>
        </div>
      </div>
    </section>

    <!-- Segmented Navigation & Content Shell -->
    <section class="app-shell-container workspace-section">
      <div class="tabs-bar-wrap">
        <v-tabs
          v-model="activeTab"
          class="segmented-tabs"
          color="primary"
          hide-slider
        >
          <v-tab class="segmented-tab" :to="{ name: 'home-generator' }" value="generator">
            <v-icon class="mr-2" size="18">mdi-script-text-outline</v-icon>
            PS Scripts
          </v-tab>
          <v-tab class="segmented-tab" :to="{ name: 'home-blog' }" value="blog">
            <v-icon class="mr-2" size="18">mdi-book-open-variant-outline</v-icon>
            Blog
          </v-tab>
          <v-tab class="segmented-tab" :to="{ name: 'home-about' }" value="about">
            <v-icon class="mr-2" size="18">mdi-account-circle-outline</v-icon>
            About Me
          </v-tab>
        </v-tabs>
      </div>

      <div class="tab-content-frame">
        <router-view />
      </div>
    </section>
  </div>
</template>

<script>
  import { blogPosts } from '@/data/blogs'

  export default {
    data () {
      return {
        blogCount: blogPosts.length,
      }
    },
    computed: {
      activeTab () {
        const routeTabMapping = {
          'home-generator': 'generator',
          'home-blog': 'blog',
          'home-about': 'about',
        }
        return routeTabMapping[this.$route.name] || 'generator'
      },
    },
  }
</script>

<style scoped>
.home-container {
  background-color: var(--bg-primary);
}

.hero-section {
  position: relative;
  overflow: hidden;
  padding: 40px 0 32px;
  border-bottom: 1px solid var(--border-color);
  background: radial-gradient(
    ellipse 80% 70% at 50% -10%,
    var(--brand-soft),
    transparent 70%
  );
}

.hero-grid-bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, var(--border-color) 1px, transparent 1px),
    linear-gradient(to bottom, var(--border-color) 1px, transparent 1px);
  background-size: 36px 36px;
  opacity: 0.28;
  mask-image: radial-gradient(ellipse 75% 75% at 50% 25%, #000 20%, transparent 80%);
  -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 25%, #000 20%, transparent 80%);
  pointer-events: none;
}

.hero-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--brand-primary);
  background-color: var(--brand-soft);
  border: 1px solid var(--border-color);
  margin-bottom: 14px;
}

.hero-title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 10px;
}

.bc-logo {
  height: 54px;
  width: auto;
  object-fit: contain;
}

.hero-title {
  font-size: clamp(1.85rem, 3.6vw, 2.75rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: var(--text-primary);
  margin: 0;
}

.hero-subtitle {
  max-width: 640px;
  margin: 0 0 18px;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--text-secondary);
}

.hero-stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.workspace-section {
  padding-top: 24px;
}

.tabs-bar-wrap {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 16px;
}

.segmented-tabs {
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 4px;
  height: auto !important;
}

.segmented-tabs :deep(.v-slide-group__content) {
  gap: 4px;
}

.segmented-tab {
  min-height: 38px !important;
  height: 38px !important;
  border-radius: 8px !important;
  text-transform: none !important;
  letter-spacing: 0 !important;
  font-weight: 600 !important;
  font-size: 0.875rem !important;
  color: var(--text-secondary) !important;
  transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.segmented-tab.v-tab--selected {
  background-color: var(--bg-card) !important;
  color: var(--brand-primary) !important;
  box-shadow: var(--shadow-sm);
}

.tab-content-frame {
  border-radius: 16px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-secondary);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

@media (max-width: 600px) {
  .hero-section {
    padding: 28px 0 24px;
  }

  .bc-logo {
    height: 44px;
  }

  .tabs-bar-wrap {
    width: 100%;
  }

  .segmented-tabs {
    width: 100%;
  }

  .segmented-tab {
    flex: 1 1 0;
    padding: 0 8px !important;
    font-size: 0.8125rem !important;
  }
}
</style>
