<template>
  <v-card class="nav-card" flat>
    <v-card-text class="pa-5 pa-sm-6">
      <!-- Search & Filter Controls -->
      <div class="controls-bar mb-5">
        <v-row align="center">
          <v-col cols="12" md="7" lg="6">
            <v-text-field
              v-model="searchQuery"
              clearable
              density="compact"
              hide-details
              placeholder="Search posts by title, ID, excerpt, or tag..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              @click:clear="clearSearch"
            />
          </v-col>
          <v-col class="d-flex align-center justify-md-end" cols="12" md="5" lg="6">
            <span class="result-count">
              Showing {{ filteredPosts.length }} of {{ blogPosts.length }} articles
            </span>
          </v-col>
        </v-row>

        <!-- Quick Topic Filter Bar -->
        <div aria-label="Filter articles by topic" class="topic-pills mt-3" role="group">
          <button
            class="filter-pill"
            :class="{ 'is-active': !searchQuery || !searchQuery.trim() }"
            type="button"
            @click="clearSearch"
          >
            All
          </button>
          <button
            v-for="tag in topTags"
            :key="tag"
            class="filter-pill"
            :class="{ 'is-active': isTagSelected(tag) }"
            type="button"
            @click="filterByTag(tag)"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <!-- Blog Cards Grid -->
      <v-row v-if="filteredPosts.length > 0">
        <v-col
          v-for="post in filteredPosts"
          :key="post.id"
          class="mb-2"
          cols="12"
          md="6"
        >
          <v-card
            class="blog-post-card"
            :ripple="false"
            @click="navigateToBlog(post.id)"
            @mouseenter="prefetchBlog(post)"
            @touchstart="prefetchBlog(post)"
          >
            <div class="blog-card-inner">
              <div class="blog-meta-top">
                <span class="post-id-badge">{{ post.id }}</span>
                <span class="post-date">
                  <v-icon size="14">mdi-calendar-blank-outline</v-icon>
                  {{ post.date }}
                </span>
              </div>

              <h2 class="blog-title">{{ post.title }}</h2>

              <p class="blog-excerpt">
                {{ post.excerpt || 'Click to read this Business Central development article...' }}
              </p>

              <div v-if="post.tags && post.tags.length" class="blog-tags">
                <v-chip
                  v-for="tag in post.tags"
                  :key="tag"
                  class="clickable-tag"
                  :color="isTagSelected(tag) ? 'primary' : undefined"
                  size="small"
                  :variant="isTagSelected(tag) ? 'flat' : 'tonal'"
                  @click.stop="filterByTag(tag)"
                >
                  {{ tag }}
                </v-chip>
              </div>

              <div class="blog-card-footer">
                <span>Read article</span>
                <v-icon class="read-arrow" size="16">mdi-arrow-right</v-icon>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- No Results State -->
      <div v-else class="empty-state">
        <v-icon class="mb-3" color="secondary" size="48">mdi-file-search-outline</v-icon>
        <h3 class="empty-title">No blog posts found</h3>
        <p class="empty-subtitle">
          No articles matched "{{ searchQuery }}". Try another keyword or topic filter.
        </p>
        <v-btn
          color="primary"
          prepend-icon="mdi-refresh"
          size="small"
          variant="tonal"
          @click="clearSearch"
        >
          Reset Search
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
  import { useBlog } from '@/composables/useBlog'
  import { blogPosts } from '@/data/blogs'

  export default {
    name: 'BlogTab',
    setup () {
      const { prefetchBlogContent } = useBlog()
      return { prefetchBlogContent }
    },
    data () {
      return {
        blogPosts,
        searchQuery: '',
      }
    },
    computed: {
      blogPostsReversed () {
        return [...this.blogPosts].reverse()
      },
      topTags () {
        const counts = new Map()
        for (const post of this.blogPosts) {
          for (const rawTag of post.tags || []) {
            const tag = rawTag.replace(/^#/, '')
            counts.set(tag, (counts.get(tag) || 0) + 1)
          }
        }
        return [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 7)
          .map(([tag]) => tag)
      },
      filteredPosts () {
        const posts = this.blogPostsReversed
        if (!this.searchQuery || !this.searchQuery.trim()) {
          return posts
        }
        const query = this.searchQuery.trim().toLowerCase()
        return posts.filter(post => {
          const titleMatch = post.title && post.title.toLowerCase().includes(query)
          const excerptMatch = post.excerpt && post.excerpt.toLowerCase().includes(query)
          const idMatch = post.id && post.id.toLowerCase().includes(query)
          const tagMatch = post.tags && post.tags.some(tag => tag.toLowerCase().includes(query))
          return titleMatch || excerptMatch || idMatch || tagMatch
        })
      },
    },
    watch: {
      searchQuery (newVal) {
        const currentSearch = this.$route.query.search || ''
        const queryVal = newVal ? newVal.trim() : ''
        if (currentSearch !== queryVal) {
          const newQuery = { ...this.$route.query }
          if (queryVal) {
            newQuery.search = queryVal
          } else {
            delete newQuery.search
          }
          this.$router.replace({ query: newQuery }).catch(() => {})
        }
      },
    },
    mounted () {
      if (this.$route.query.search) {
        this.searchQuery = this.$route.query.search
      }

      // Prefetch all blog contents in background on idle
      if (typeof window !== 'undefined') {
        const queue = [...this.blogPostsReversed]
        const runPrefetchQueue = () => {
          if (queue.length === 0) return
          const nextPost = queue.shift()
          this.prefetchBlogContent(nextPost.id, nextPost.contentFile).then(() => {
            setTimeout(runPrefetchQueue, 300)
          })
        }

        if ('requestIdleCallback' in window) {
          window.requestIdleCallback(() => {
            setTimeout(runPrefetchQueue, 1000)
          })
        } else {
          setTimeout(runPrefetchQueue, 2000)
        }
      }
    },
    methods: {
      navigateToBlog (blogId) {
        this.$router.push(`/blog/${blogId}`)
      },
      prefetchBlog (post) {
        this.prefetchBlogContent(post.id, post.contentFile)
      },
      clearSearch () {
        this.searchQuery = ''
      },
      filterByTag (tag) {
        if (this.searchQuery && this.searchQuery.trim().toLowerCase() === tag.trim().toLowerCase()) {
          this.searchQuery = ''
        } else {
          this.searchQuery = tag
        }
      },
      isTagSelected (tag) {
        if (!this.searchQuery) return false
        return this.searchQuery.trim().toLowerCase() === tag.trim().toLowerCase()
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

.topic-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-pill {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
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

.blog-post-card {
  height: 100%;
  cursor: pointer;
  border-radius: 14px !important;
  background-color: var(--bg-card) !important;
  border: 1px solid var(--border-color) !important;
  box-shadow: var(--shadow-sm) !important;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.blog-post-card:hover {
  transform: translateY(-3px);
  border-color: var(--border-hover) !important;
  box-shadow: var(--shadow-md) !important;
}

.blog-card-inner {
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.blog-meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.post-id-badge {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  background-color: var(--brand-soft);
  color: var(--brand-primary);
  border: 1px solid var(--border-color);
  white-space: nowrap;
}

.post-date {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.blog-title {
  margin: 0 0 8px;
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.38;
  color: var(--text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.18s ease;
}

.blog-post-card:hover .blog-title {
  color: var(--brand-primary);
}

.blog-excerpt {
  margin: 0 0 14px;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1 0 auto;
}

.blog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.clickable-tag {
  cursor: pointer;
  white-space: nowrap;
}

.blog-card-footer {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--brand-primary);
}

.read-arrow {
  transition: transform 0.18s ease;
}

.blog-post-card:hover .read-arrow {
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
