/**
 * Serialized lazy-loader and renderer for Mermaid diagrams.
 *
 * Mermaid keeps a single global config object internally, so concurrent
 * `initialize()` + `render()` calls can race across components (e.g. when
 * toggling dark mode or mounting Step 1 and Step 2 together). Every render
 * runs through a promise queue to guarantee consistent theme variables.
 */

import { readonly, ref } from 'vue'

let mermaidPromise = null
let activeTheme = null
let renderQueue = Promise.resolve()
let uidCounter = 0

// Shared reactive dark-mode flag synchronized with `html.dark-mode`.
const darkModeRef = ref(false)
let darkObserver = null

function syncDarkMode () {
  if (typeof document !== 'undefined') {
    darkModeRef.value = document.documentElement.classList.contains('dark-mode')
  }
}

export function useIsDarkMode () {
  if (typeof document !== 'undefined' && !darkObserver) {
    syncDarkMode()
    darkObserver = new MutationObserver(syncDarkMode)
    darkObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
  }
  return readonly(darkModeRef)
}

function loadMermaid () {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(mod => mod.default || mod)
  }
  return mermaidPromise
}

function buildConfig (isDark) {
  const palette = isDark
    ? {
        bg: '#0f172a',
        surface: '#1e293b',
        subtle: '#172033',
        text: '#e2e8f0',
        muted: '#94a3b8',
        border: '#475569',
        line: '#64748b',
        sky: '#38bdf8',
        skySoft: 'rgba(14, 165, 233, 0.14)',
        indigoSoft: 'rgba(99, 102, 241, 0.16)',
        emeraldSoft: 'rgba(16, 185, 129, 0.16)',
        amberSoft: 'rgba(245, 158, 11, 0.16)',
        roseSoft: 'rgba(244, 63, 94, 0.18)',
      }
    : {
        bg: '#ffffff',
        surface: '#f8fafc',
        subtle: '#f1f5f9',
        text: '#0f172a',
        muted: '#475569',
        border: '#cbd5e1',
        line: '#64748b',
        sky: '#0284c7',
        skySoft: '#e0f2fe',
        indigoSoft: '#e0e7ff',
        emeraldSoft: '#d1fae5',
        amberSoft: '#fef3c7',
        roseSoft: '#ffe4e6',
      }

  return {
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    fontFamily: 'Roboto, ui-sans-serif, system-ui, -apple-system, sans-serif',
    flowchart: {
      htmlLabels: true,
      curve: 'basis',
      nodeSpacing: 44,
      rankSpacing: 52,
      padding: 14,
      useMaxWidth: true,
    },
    sequence: {
      diagramMarginX: 24,
      diagramMarginY: 16,
      actorMargin: 48,
      width: 170,
      height: 46,
      boxMargin: 8,
      boxTextMargin: 8,
      noteMargin: 12,
      messageMargin: 44,
      messageAlign: 'center',
      mirrorActors: false,
      bottomMarginAdj: 12,
      useMaxWidth: false,
      wrap: true,
      wrapPadding: 10,
      rightAngles: false,
      showSequenceNumbers: false,
    },
    themeVariables: {
      darkMode: isDark,
      background: 'transparent',
      primaryColor: palette.surface,
      primaryTextColor: palette.text,
      primaryBorderColor: palette.border,
      secondaryColor: palette.subtle,
      secondaryTextColor: palette.text,
      secondaryBorderColor: palette.border,
      tertiaryColor: palette.skySoft,
      tertiaryTextColor: palette.text,
      tertiaryBorderColor: palette.sky,
      lineColor: palette.line,
      textColor: palette.text,
      mainBkg: palette.surface,
      nodeBorder: palette.border,
      clusterBkg: palette.subtle,
      clusterBorder: palette.border,
      edgeLabelBackground: isDark ? '#0f172a' : '#ffffff',
      // Sequence diagram specific variables
      actorBkg: palette.surface,
      actorBorder: palette.border,
      actorTextColor: palette.text,
      actorLineColor: palette.border,
      signalColor: palette.line,
      signalTextColor: palette.text,
      labelBoxBkgColor: palette.subtle,
      labelBoxBorderColor: palette.border,
      labelTextColor: palette.text,
      loopTextColor: palette.muted,
      activationBorderColor: palette.sky,
      activationBkgColor: palette.skySoft,
      noteBkgColor: palette.amberSoft,
      noteTextColor: palette.text,
      noteBorderColor: '#f59e0b',
      fontSize: '13px',
    },
  }
}

/**
 * Renders a Mermaid definition string to SVG.
 * @param {string} code Mermaid diagram source
 * @param {boolean} isDark Whether the app is currently in dark mode
 * @returns {Promise<string>} Rendered SVG markup
 */
export function renderMermaid (code, isDark) {
  const task = renderQueue.then(async () => {
    const mermaid = await loadMermaid()
    if (activeTheme !== isDark) {
      mermaid.initialize(buildConfig(isDark))
      activeTheme = isDark
    }
    uidCounter += 1
    const id = `alr-mermaid-${uidCounter}`
    const { svg } = await mermaid.render(id, code)
    return svg
  })
  // Never let a single syntax error wedge subsequent renders.
  renderQueue = task.catch(() => {})
  return task
}
