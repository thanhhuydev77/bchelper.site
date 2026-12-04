import { reactive, ref } from 'vue'
import { highlightCode, isJsonCode } from '@/utils/alHighlighter'

const blogCache = reactive({})
const postUrl = path => import.meta.env.BASE_URL + path.replace(/^\//, '')

function processBlogHtml (html) {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const container = doc.querySelector('.container') || doc.body

  // Resolve relative blog assets against the site's base in both history modes.
  container.querySelectorAll('img[src^="../blogAsset/"], a[href^="../blogAsset/"]').forEach(element => {
    const attribute = element.tagName === 'IMG' ? 'src' : 'href'
    element.setAttribute(attribute, postUrl(element.getAttribute(attribute).slice(3)))
  })

  // Force lazy loading on all nested images
  container.querySelectorAll('img').forEach(img => {
    img.setAttribute('loading', 'lazy')
  })

  // Wrap standalone tables in a horizontal scroll wrapper for mobile
  container.querySelectorAll('table').forEach(table => {
    if (table.closest('.table-wrapper')) return
    const wrapper = doc.createElement('div')
    wrapper.className = 'table-wrapper'
    table.parentNode.insertBefore(wrapper, table)
    wrapper.appendChild(table)
  })

  // Ensure every code block has a header, copy button, and AL/JSON syntax highlighting
  container.querySelectorAll('.code-wrapper').forEach(wrapper => {
    const codeEl = wrapper.querySelector('pre code')
    const rawCode = codeEl ? codeEl.textContent : ''
    let header = wrapper.querySelector('.code-header')

    if (!header) {
      const defaultTitle = isJsonCode(rawCode) ? 'app.json' : 'AL'
      header = doc.createElement('div')
      header.className = 'code-header'
      header.innerHTML = `<div class="dot red"></div><div class="dot yellow"></div><div class="dot green"></div><div class="code-title">${defaultTitle}</div>`
      wrapper.insertBefore(header, wrapper.firstChild)
    }

    const titleText = header.querySelector('.code-title')?.textContent || ''
    if (codeEl && rawCode) {
      codeEl.innerHTML = highlightCode(rawCode, titleText)
    }

    if (!header.querySelector('.copy-code-btn')) {
      const copyBtn = doc.createElement('button')
      copyBtn.className = 'copy-code-btn'
      copyBtn.type = 'button'
      copyBtn.innerHTML = '<i class="ri-file-copy-line"></i> Copy'
      header.appendChild(copyBtn)
    }
  })

  // Highlight any standalone <pre><code> outside .code-wrapper
  container.querySelectorAll('pre code').forEach(codeEl => {
    if (codeEl.closest('.code-wrapper')) return
    const rawCode = codeEl.textContent
    if (rawCode) {
      codeEl.innerHTML = highlightCode(rawCode)
    }
  })

  return container.outerHTML
}

export function useBlog () {
  const loading = ref(false)
  const error = ref(null)

  async function getBlogContent (blogId, contentFile) {
    if (blogCache[blogId]) {
      return blogCache[blogId]
    }

    loading.value = true
    error.value = null
    try {
      const response = await fetch(postUrl(contentFile))
      if (!response.ok) {
        throw new Error(`Failed to fetch blog content: ${response.statusText}`)
      }
      const html = await response.text()
      const cleanedContent = processBlogHtml(html)
      blogCache[blogId] = cleanedContent
      return cleanedContent
    } catch (err) {
      console.error(`Error loading blog content for ${blogId}:`, err)
      error.value = err.message || 'Error loading blog content'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function prefetchBlogContent (blogId, contentFile) {
    if (blogCache[blogId]) return

    try {
      const response = await fetch(postUrl(contentFile))
      if (response.ok) {
        const html = await response.text()
        blogCache[blogId] = processBlogHtml(html)
      }
    } catch (err) {
      console.warn(`Error prefetching blog content for ${blogId}:`, err)
    }
  }

  return {
    loading,
    error,
    getBlogContent,
    prefetchBlogContent,
    blogCache,
  }
}
