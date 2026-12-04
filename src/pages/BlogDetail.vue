<template>
  <div class="blog-detail-container">
    <!-- Reading Progress Bar -->
    <div aria-hidden="true" class="reading-progress-track">
      <div class="reading-progress-fill" :style="{ width: `${readingProgress}%` }" />
    </div>

    <div class="article-shell">
      <!-- Top Article Bar -->
      <div class="article-topbar">
        <v-btn
          class="px-2"
          color="primary"
          prepend-icon="mdi-arrow-left"
          size="small"
          variant="text"
          @click="goBack"
        >
          Back to Blog
        </v-btn>

        <div v-if="blog.id" class="article-meta-pills">
          <span class="article-id-chip">{{ blog.id }}</span>
          <span v-if="blog.date" class="article-date-chip">
            <v-icon size="14">mdi-calendar-blank-outline</v-icon>
            {{ blog.date }}
          </span>
        </div>
      </div>

      <div v-if="blog.tags && blog.tags.length" class="article-tags-bar">
        <v-chip
          v-for="tag in blog.tags"
          :key="tag"
          size="small"
          variant="tonal"
        >
          {{ tag }}
        </v-chip>
      </div>

      <div class="blog-body">
        <!-- Loading Skeleton State -->
        <div v-if="loading" class="container pa-6">
          <v-skeleton-loader
            class="bg-transparent"
            type="article, image, paragraph, paragraph"
          />
        </div>

        <!-- Error / Fallback State -->
        <div v-else-if="error" class="container text-center py-12">
          <v-icon class="mb-4" color="error" size="56">mdi-alert-circle-outline</v-icon>
          <h3 class="text-h5 mb-2">Error Loading Blog Content</h3>
          <p class="text-body-1 text-medium-emphasis mb-6">{{ error }}</p>
          <v-btn color="primary" @click="goBack">Back to Blog</v-btn>
        </div>

        <!-- Blog HTML Content -->
        <div v-else @click="handleContentClick" v-html="blog.content" />
      </div>
    </div>
  </div>
</template>

<script>
  import { useBlog } from '@/composables/useBlog'
  import { blogDataMap } from '@/data/blogs'

  export default {
    name: 'BlogDetail',
    setup () {
      const { getBlogContent, loading, error } = useBlog()
      return { getBlogContent, loading, error }
    },
    data () {
      return {
        readingProgress: 0,
        blog: {
          id: '',
          title: '',
          date: '',
          tags: [],
          content: '',
        },
      }
    },
    async mounted () {
      window.addEventListener('scroll', this.updateReadingProgress, { passive: true })

      const blogId = this.$route.params.id

      if (blogDataMap[blogId]) {
        const post = blogDataMap[blogId]
        this.blog.id = post.id
        this.blog.title = post.title
        this.blog.date = post.date
        this.blog.tags = post.tags || []

        try {
          this.blog.content = await this.getBlogContent(post.id, post.contentFile)
        } catch {
          // Handled by loading/error ref in setup()
        }
      } else {
        this.blog.content = '<div class="container"><p>Blog post not found</p></div>'
      }

      this.$nextTick(() => {
        this.updateReadingProgress()
      })
    },
    beforeUnmount () {
      window.removeEventListener('scroll', this.updateReadingProgress)
    },
    methods: {
      goBack () {
        this.$router.push('/blog')
      },
      updateReadingProgress () {
        const doc = document.documentElement
        const scrollTop = window.scrollY || doc.scrollTop
        const scrollable = doc.scrollHeight - window.innerHeight
        if (scrollable <= 0) {
          this.readingProgress = 0
          return
        }
        this.readingProgress = Math.min(100, Math.max(0, (scrollTop / scrollable) * 100))
      },
      handleContentClick (event) {
        const copyBtn = event.target.closest('.copy-code-btn')
        if (!copyBtn) return

        const wrapper = copyBtn.closest('.code-wrapper')
        if (!wrapper) return

        const codeEl = wrapper.querySelector('pre code')
        if (!codeEl) return

        const codeText = codeEl.innerText

        navigator.clipboard.writeText(codeText).then(() => {
          copyBtn.innerHTML = '<i class="ri-checkbox-circle-line"></i> Copied!'
          copyBtn.classList.add('copied')
          setTimeout(() => {
            copyBtn.innerHTML = '<i class="ri-file-copy-line"></i> Copy'
            copyBtn.classList.remove('copied')
          }, 2000)
        }).catch(err => {
          console.error('Failed to copy text: ', err)
        })
      },
    },
  }
</script>

<style lang="scss">
@use '@/styles/blog.scss';

.reading-progress-track {
  position: fixed;
  top: 64px;
  left: 0;
  right: 0;
  height: 3px;
  background: transparent;
  z-index: 890;
  pointer-events: none;
}

.reading-progress-fill {
  height: 100%;
  background-color: var(--brand-primary);
  transition: width 0.08s linear;
}

.article-shell {
  max-width: 920px;
  margin: 0 auto;
  width: 100%;
}

.article-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.article-meta-pills {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.article-id-chip {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  background-color: var(--brand-soft);
  color: var(--brand-primary);
  border: 1px solid var(--border-color);
}

.article-date-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.article-tags-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.blog-detail-container {
  min-height: calc(100vh - 64px);
  display: flex;
  flex-direction: column;
}

.blog-body {
  padding: 0;
  color: var(--text-primary);
  line-height: 1.75;
  flex: 1;
}
</style>
