<template>
  <v-card class="nav-card" flat>
    <v-card-text class="pa-5 pa-sm-6">
      <!-- Search & Category Filter Bar -->
      <div class="controls-bar mb-5">
        <v-row align="center" class="ga-y-2">
          <v-col cols="12" md="6" lg="5">
            <v-text-field
              v-model="searchQuery"
              clearable
              density="compact"
              hide-details
              placeholder="Search script generators..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              @click:clear="resetFilters"
            />
          </v-col>
          <v-col class="d-flex align-center justify-md-end" cols="12" md="6" lg="7">
            <span class="result-count">
              Showing {{ filteredItems.length }} of {{ items.length }} generators
            </span>
          </v-col>
        </v-row>

        <div aria-label="Filter generators by category" class="category-pills mt-3" role="group">
          <button
            v-for="cat in categories"
            :key="cat"
            class="filter-pill"
            :class="{ 'is-active': selectedCategory === cat }"
            type="button"
            @click="selectedCategory = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <!-- Generator Cards Grid -->
      <v-row v-if="filteredItems.length > 0">
        <v-col
          v-for="item in filteredItems"
          :key="item.url"
          class="mb-1"
          cols="12"
          lg="4"
          sm="6"
        >
          <v-card
            class="feature-tile"
            :ripple="false"
            :to="item.url"
          >
            <div class="tile-inner">
              <div class="tile-top">
                <span class="tile-icon-box" :class="`tone-${item.tone}`">
                  <v-icon size="22">{{ item.icon }}</v-icon>
                </span>
                <span class="tile-category">{{ item.category }}</span>
              </div>

              <h2 class="tile-title">{{ item.title }}</h2>
              <p class="tile-desc">{{ item.description }}</p>

              <div class="tile-footer">
                <span>Open generator</span>
                <v-icon class="tile-arrow" size="16">mdi-arrow-right</v-icon>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Empty State -->
      <div v-else class="empty-state">
        <v-icon class="mb-3" color="secondary" size="48">mdi-console-line</v-icon>
        <h3 class="empty-title">No matching generators</h3>
        <p class="empty-subtitle">
          Try clearing your search or selecting a different category.
        </p>
        <v-btn
          color="primary"
          prepend-icon="mdi-refresh"
          size="small"
          variant="tonal"
          @click="resetFilters"
        >
          Reset Filters
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
  export default {
    name: 'GeneratorTab',
    data () {
      return {
        searchQuery: '',
        selectedCategory: 'All',
        categories: ['All', 'Server & Setup', 'Integration & API', 'Database & Apps', 'Docker'],
        items: [
          {
            title: 'Enable Development',
            icon: 'mdi-dev-to',
            category: 'Server & Setup',
            tone: 'blue',
            url: '/BCEnableDevMode',
            description: 'Enable development mode for your BC instance',
          },
          {
            title: 'Apply License',
            icon: 'mdi-license',
            category: 'Server & Setup',
            tone: 'blue',
            url: '/BCImportLicense',
            description: 'Import and apply BC licenses',
          },
          {
            title: 'Enable Integration',
            icon: 'mdi-api',
            category: 'Integration & API',
            tone: 'teal',
            url: '/BCEnableIntegration',
            description: 'Configure API integration settings',
          },
          {
            title: 'Change Authentication Type',
            icon: 'mdi-account-convert',
            category: 'Server & Setup',
            tone: 'blue',
            url: '/BCChangeAuthType',
            description: 'Switch between authentication methods',
          },
          {
            title: 'Add BC Instance',
            icon: 'mdi-plus-circle',
            category: 'Server & Setup',
            tone: 'blue',
            url: '/BCAddInstance',
            description: 'Create a new BC instance',
          },
          {
            title: 'Add New User',
            icon: 'mdi-account-plus',
            category: 'Server & Setup',
            tone: 'blue',
            url: '/BCAddNewUser',
            description: 'Add new users to your BC system',
          },
          {
            title: 'Build API URL',
            icon: 'mdi-link-variant',
            category: 'Integration & API',
            tone: 'teal',
            url: '/BCBuildApiUrl',
            description: 'Generate and configure API URLs',
          },
          {
            title: 'Database Backup/Restore',
            icon: 'mdi-database',
            category: 'Database & Apps',
            tone: 'indigo',
            url: '/BCDatabaseBackup',
            description: 'Manage database backups and restores',
          },
          {
            title: 'Manage App (Publish/Install)',
            icon: 'mdi-package-variant',
            category: 'Database & Apps',
            tone: 'indigo',
            url: '/BCManageApp',
            description: 'Publish and install BC applications',
          },
          {
            title: 'Create Docker BC',
            icon: 'mdi-docker',
            category: 'Docker',
            tone: 'sky',
            url: '/BCCreateDocker',
            description: 'Set up BC in Docker containers',
          },
        ],
      }
    },
    computed: {
      filteredItems () {
        const query = (this.searchQuery || '').trim().toLowerCase()
        return this.items.filter(item => {
          const categoryMatch = this.selectedCategory === 'All' || item.category === this.selectedCategory
          if (!categoryMatch) return false
          if (!query) return true
          return item.title.toLowerCase().includes(query)
            || item.description.toLowerCase().includes(query)
            || item.category.toLowerCase().includes(query)
        })
      },
    },
    methods: {
      resetFilters () {
        this.searchQuery = ''
        this.selectedCategory = 'All'
      },
    },
  }
</script>

<style scoped>
.nav-card {
  background-color: var(--bg-secondary) !important;
  border-radius: 0 !important;
}

.result-count {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-muted);
}

.category-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-pill {
  padding: 6px 13px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.18s ease;
  white-space: nowrap;
}

.filter-pill:hover {
  color: var(--text-primary);
  border-color: var(--border-hover);
}

.filter-pill.is-active {
  background-color: var(--brand-soft);
  color: var(--brand-primary);
  border-color: var(--brand-primary);
}

.feature-tile {
  display: block;
  height: 100%;
  border-radius: 14px !important;
  background-color: var(--bg-card) !important;
  border: 1px solid var(--border-color) !important;
  box-shadow: var(--shadow-sm) !important;
  text-decoration: none;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.feature-tile:hover {
  transform: translateY(-3px);
  border-color: var(--border-hover) !important;
  box-shadow: var(--shadow-md) !important;
}

.tile-inner {
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.tile-icon-box {
  width: 44px;
  height: 44px;
  border-radius: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tile-icon-box.tone-blue {
  background-color: rgba(0, 120, 212, 0.12);
  color: #0078D4;
}

.tile-icon-box.tone-teal {
  background-color: rgba(13, 148, 136, 0.12);
  color: #0D9488;
}

.tile-icon-box.tone-indigo {
  background-color: rgba(79, 70, 229, 0.12);
  color: #4F46E5;
}

.tile-icon-box.tone-sky {
  background-color: rgba(2, 132, 199, 0.12);
  color: #0284C7;
}

html.dark-mode .tile-icon-box.tone-blue {
  background-color: rgba(56, 189, 248, 0.15);
  color: #38BDF8;
}

html.dark-mode .tile-icon-box.tone-teal {
  background-color: rgba(45, 212, 191, 0.15);
  color: #2DD4BF;
}

html.dark-mode .tile-icon-box.tone-indigo {
  background-color: rgba(129, 140, 248, 0.16);
  color: #818CF8;
}

html.dark-mode .tile-icon-box.tone-sky {
  background-color: rgba(56, 189, 248, 0.16);
  color: #7DD3FC;
}

.tile-category {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-muted);
  background-color: var(--bg-subtle);
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  white-space: nowrap;
}

.tile-title {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-primary);
  transition: color 0.18s ease;
}

.feature-tile:hover .tile-title {
  color: var(--brand-primary);
}

.tile-desc {
  margin: 0 0 16px;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1 0 auto;
}

.tile-footer {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--brand-primary);
}

.tile-arrow {
  transition: transform 0.18s ease;
}

.feature-tile:hover .tile-arrow {
  transform: translateX(3px);
}

.empty-state {
  text-align: center;
  padding: 48px 16px;
}

.empty-title {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
}

.empty-subtitle {
  margin: 0 0 16px;
  font-size: 0.875rem;
  color: var(--text-secondary);
}
</style>
