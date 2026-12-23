/**
 * Pure builders that turn AL Review JSON data into Mermaid diagram definitions.
 *
 * Each builder returns `{ code, ...meta }` so components can bind interactive
 * hover tooltips (`useFnTooltip`) and click navigation (`InspectorDrawer`) onto
 * the SVG rendered by Mermaid without using `securityLevel: 'loose'`.
 */
import {
  isClickableFn,
  kindTone,
  PARTICIPANT_KINDS,
  resolveParticipantKind,
  resolveScopeStatus,
  SCOPE_CATEGORIES,
  SCOPE_CATEGORY_TYPES,
  SCOPE_STATUS_META,
} from './constants'
import { buildSequenceTree } from './sequenceTree'

/** Escapes text used inside quoted Mermaid mindmap node labels (`id["..."]`). */
function escapeMindmapLabel (raw) {
  return String(raw ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/"/g, "'")
    .trim()
}

/**
 * Step 1 · Scope mindmap (`mindmap`).
 * Renders ONLY the root task label, category branch labels, and touched AL object names.
 * No logic or parameters are shown inside the diagram; full details live in `nodeMeta` for hover tooltips.
 */
export function buildScopeMindmapMermaid (data) {
  const groups = Array.isArray(data?.groups) ? data.groups : []
  const byType = new Map()

  for (const group of groups) {
    if (!group?.type || !SCOPE_CATEGORY_TYPES[group.type]) continue
    const list = byType.get(group.type) || []
    for (const item of Array.isArray(group.items) ? group.items : []) {
      if (item?.name) list.push(item)
    }
    byType.set(group.type, list)
  }

  const rootLabel = escapeMindmapLabel(data?.root || 'Task Scope')
  const lines = [
    'mindmap',
    `  root("${rootLabel}")`,
    '    :::scope-root',
  ]

  const nodeMeta = new Map()
  const categoryCounts = []
  let totalObjects = 0
  let seq = 0

  for (const category of SCOPE_CATEGORIES) {
    const items = byType.get(category.type) || []
    categoryCounts.push({
      ...category,
      count: items.length,
    })
    if (items.length === 0) continue

    totalObjects += items.length
    const branchId = `grp_${category.type}`
    lines.push(`    ${branchId}["${escapeMindmapLabel(category.label)}"]`)
    lines.push(`      :::scope-cat scope-${category.type}`)

    for (const item of items) {
      const id = `sc_${seq}`
      seq += 1
      const label = escapeMindmapLabel(item.name)
      const statusKey = resolveScopeStatus(item.status)
      const statusTone = SCOPE_STATUS_META[statusKey].tone
      lines.push(`      ${id}["${label}"]`)
      lines.push(`        :::scope-leaf scope-status-${statusKey} ${id}`)
      nodeMeta.set(id, {
        id,
        label,
        category: category.type,
        categoryLabel: category.label,
        tone: category.tone,
        statusKey,
        statusTone,
        item,
      })
    }
  }

  return {
    code: lines.join('\n'),
    nodeMeta,
    categoryCounts,
    totalObjects,
  }
}

/**
 * Finds the rendered Mermaid mindmap leaf `<g>` elements mapped to their
 * synthetic node IDs (`sc_0`, `sc_1`, ...).
 */
export function findMindmapNodeElements (svgEl, nodeMeta) {
  const matches = []
  if (!svgEl || !nodeMeta?.size) return matches

  const candidates = [...svgEl.querySelectorAll('g.mindmap-node, g.node')]
  const used = new Set()
  const normalizeText = value => String(value ?? '').replace(/\s+/g, ' ').trim()

  for (const [id, meta] of nodeMeta.entries()) {
    let found = candidates.find(el => !used.has(el) && el.classList.contains(id))
    if (!found) {
      found = candidates.find(el => !used.has(el) && el.getAttribute('data-id') === id)
    }
    if (!found) {
      found = candidates.find(el => {
        if (used.has(el)) return false
        const domId = el.getAttribute('id') || ''
        return domId === id || domId.includes(`-${id}-`) || domId.endsWith(`-${id}`)
      })
    }
    if (!found) {
      const target = normalizeText(meta.label)
      found = candidates.find(el => !used.has(el) && el.classList.contains('scope-leaf') && normalizeText(el.textContent) === target)
    }
    if (found) {
      used.add(found)
      matches.push({ el: found, id, meta })
    }
  }

  return matches
}

/** Escapes text used inside double-quoted Mermaid flowchart node/edge labels. */
function escapeFlowLabel (raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '#quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\|/g, '#124;')
    .replace(/\r?\n/g, '<br/>')
}

/** Escapes text used in Mermaid sequenceDiagram participant/message labels. */
function escapeSeqLabel (raw) {
  return String(raw ?? '')
    .replace(/#/g, '#35;')
    .replace(/;/g, '#59;')
    .replace(/</g, '#lt;')
    .replace(/>/g, '#gt;')
    .replace(/\r?\n/g, ' ')
    .trim()
}

/** Escapes text used inside double-quoted Mermaid `treeView` node names. */
function escapeTreeViewLabel (raw) {
  let text = String(raw ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/"/g, "'")
    .replace(/%%/g, '% %')
    .replace(/\s+/g, ' ')
    .trim()

  // Avoid triggering Mermaid's backtick-wrapped markdown label syntax on plain names.
  while (text.length >= 2 && text.startsWith('`') && text.endsWith('`')) {
    text = text.slice(1, -1).trim()
  }

  // Strip trailing `/` so procedure/step names are not misparsed as directories.
  return text.replace(/\/+$/, '').trim()
}

/** Escapes text used after `##` in Mermaid `treeView` node descriptions. */
function escapeTreeViewDesc (raw) {
  return String(raw ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/%%/g, '% %')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Step 3 · Sequence Call Tree rendered with Mermaid v13's native `treeView` diagram.
 * Reuses `buildSequenceTree` so Table filtering, `parentId`, CFG inference, and
 * participant call-stack nesting remain identical.
 * Returns `{ code, participantMeta, rowMeta, stepCount }` where `rowMeta` aligns 1-to-1
 * with rendered `g.tree-view > g[data-id]` rows in exact preorder.
 */
export function buildSequenceTreeViewMermaid (flow, functions = {}) {
  const tree = buildSequenceTree(flow, functions)
  if (tree.roots.length === 0) {
    return {
      code: '',
      participantMeta: tree.participantMeta,
      rowMeta: [],
      stepCount: 0,
    }
  }

  const lines = ['treeView']
  const rowMeta = []

  function emit (nodes) {
    for (const node of nodes) {
      const indent = '  '.repeat(node.depth)
      const labelParts = [node.label]
      if (node.hasVar) labelParts.push('[var]')
      if (node.clickable) labelParts.push('↗')

      const safeLabel = escapeTreeViewLabel(labelParts.join(' ')) || 'Step'
      const safeKind = String(node.effectiveKind || 'new').replace(/[^A-Za-z0-9_-]/g, '') || 'new'
      const cls = `tv_${safeKind}`
      const descText = node.isSelf
        ? node.toParticipant.name
        : `${node.fromParticipant.name} → ${node.toParticipant.name}`
      const safeDesc = escapeTreeViewDesc(descText)

      lines.push(`${indent}"${safeLabel}" :::${cls}${safeDesc ? ` ## ${safeDesc}` : ''}`)
      rowMeta.push(node)

      if (node.children.length > 0) {
        emit(node.children)
      }
    }
  }

  emit(tree.roots)

  return {
    code: lines.join('\n'),
    participantMeta: tree.participantMeta,
    rowMeta,
    stepCount: tree.stepCount,
  }
}

function getTonePalette (isDark) {
  return isDark
    ? {
        text: '#e2e8f0',
        muted: '#94a3b8',
        surface: '#1e293b',
        border: '#475569',
        line: '#64748b',
        blue: '#60a5fa',
        blueBg: '#172554',
        sky: '#38bdf8',
        skyBg: '#0c2d48',
        indigo: '#818cf8',
        indigoBg: '#1e1b4b',
        emerald: '#34d399',
        emeraldBg: '#064e3b',
        emeraldLine: '#10b981',
        amber: '#fbbf24',
        amberBg: '#451a03',
        amberBorder: '#f59e0b',
        cyan: '#22d3ee',
        cyanBg: '#083344',
        cyanBorder: '#06b6d4',
        rose: '#fb7185',
        roseBg: '#4c0519',
        roseLine: '#f43f5e',
      }
    : {
        text: '#0f172a',
        muted: '#475569',
        surface: '#f8fafc',
        border: '#cbd5e1',
        line: '#64748b',
        blue: '#2563eb',
        blueBg: '#eff6ff',
        sky: '#0284c7',
        skyBg: '#e0f2fe',
        indigo: '#4f46e5',
        indigoBg: '#eef2ff',
        emerald: '#065f46',
        emeraldBg: '#ecfdf5',
        emeraldLine: '#10b981',
        amber: '#92400e',
        amberBg: '#fffbeb',
        amberBorder: '#f59e0b',
        cyan: '#155e75',
        cyanBg: '#ecfeff',
        cyanBorder: '#06b6d4',
        rose: '#9f1239',
        roseBg: '#fff1f2',
        roseLine: '#f43f5e',
      }
}

function formatNodeShape (id, label, shape) {
  const safe = escapeFlowLabel(label)
  switch (shape) {
    case 'stadium': {
      return `${id}(["${safe}"])`
    }
    case 'diamond': {
      return `${id}{"${safe}"}`
    }
    case 'rounded': {
      return `${id}("${safe}")`
    }
    case 'double-circle': {
      return `${id}((("${safe}")))`
    }
    default: {
      return `${id}["${safe}"]`
    }
  }
}

/**
 * Step 1 · Business flowchart (`flowchart LR`).
 * Uses synthetic IDs (`bf_0`, `bf_1`, ...) to avoid Mermaid reserved-word collisions.
 */
export function buildBusinessFlowMermaid (data, isDark = false) {
  const nodes = Array.isArray(data?.nodes) ? data.nodes : []
  const edges = Array.isArray(data?.edges) ? data.edges : []
  const p = getTonePalette(isDark)

  const idMap = new Map()
  const nodeMeta = new Map()
  const lines = ['flowchart LR']

  nodes.forEach((node, idx) => {
    const safeId = `bf_${idx}`
    idMap.set(node.id, safeId)
    nodeMeta.set(safeId, node)

    const type = node.type || 'process'
    const shape = type === 'start'
      ? 'stadium'
      : type === 'decision'
        ? 'diamond'
        : type === 'success'
          ? 'rounded'
          : 'rect'

    lines.push(`  ${formatNodeShape(safeId, node.label || node.id, shape)}:::${type}`)
  })

  const linkStyles = []
  let edgeIdx = 0
  for (const edge of edges) {
    const fromId = idMap.get(edge.from)
    const toId = idMap.get(edge.to)
    if (!fromId || !toId) continue

    const targetNode = nodes.find(n => n.id === edge.to)
    const isError = edge.style === 'error' || targetNode?.type === 'error'
    const isSuccess = edge.style === 'success'

    const arrow = edge.label
      ? `-->|"${escapeFlowLabel(edge.label)}"|`
      : '-->'
    lines.push(`  ${fromId} ${arrow} ${toId}`)

    if (isError) {
      linkStyles.push(`  linkStyle ${edgeIdx} stroke:${p.roseLine},stroke-width:2px,color:${p.rose}`)
    } else if (isSuccess) {
      linkStyles.push(`  linkStyle ${edgeIdx} stroke:${p.emeraldLine},stroke-width:2px,color:${p.emerald}`)
    } else {
      linkStyles.push(`  linkStyle ${edgeIdx} stroke:${p.line},stroke-width:1.8px,color:${p.muted}`)
    }
    edgeIdx += 1
  }

  lines.push(
    ...linkStyles,
    `  classDef start fill:${p.blueBg},stroke:${p.blue},stroke-width:1.8px,color:${p.text}`,
    `  classDef process fill:${p.surface},stroke:${p.border},stroke-width:1.5px,color:${p.text}`,
    `  classDef decision fill:${p.amberBg},stroke:${p.amberBorder},stroke-width:1.8px,color:${p.text}`,
    `  classDef error fill:${p.roseBg},stroke:${p.roseLine},stroke-width:1.8px,color:${p.rose}`,
    `  classDef success fill:${p.emeraldBg},stroke:${p.emeraldLine},stroke-width:1.8px,color:${p.emerald}`,
  )

  return {
    code: lines.join('\n'),
    nodeMeta,
  }
}

/**
 * Step 3 · Sequence diagram (`sequenceDiagram`).
 * Keeps the diagram focused on the main flow (Page / Codeunit level), excluding `table`
 * columns and low-level table read/write steps (which remain in Step 5 drill-down).
 * Returns `participantMeta` and `messageMeta` arrays aligned in exact Mermaid render order.
 */
export function buildSequenceMermaid (flow, functions = {}) {
  const rawParticipants = Array.isArray(flow?.participants) ? flow.participants : []
  const messages = Array.isArray(flow?.messages) ? flow.messages : []

  const classified = rawParticipants.map((p, origIdx) => {
    const kind = resolveParticipantKind(p)
    const kindMeta = PARTICIPANT_KINDS[kind] || PARTICIPANT_KINDS.other
    return { origIdx, p, kind, tone: kindMeta.tone, muted: Boolean(kindMeta.muted) }
  })

  const nonTable = classified.filter(entry => entry.kind !== 'table')
  const kept = nonTable.length > 0 ? nonTable : classified

  const lines = ['sequenceDiagram']
  const aliasByOrigIdx = new Map()
  const participantMeta = kept.map((entry, idx) => {
    const alias = `p${idx}`
    const label = escapeSeqLabel(entry.p.name || alias).replace(/:/g, ' -')
    lines.push(`  participant ${alias} as ${label}`)
    aliasByOrigIdx.set(entry.origIdx, alias)
    return { alias, ...entry.p, kind: entry.kind, tone: entry.tone, muted: entry.muted }
  })

  const messageMeta = []
  for (const msg of messages) {
    const fromAlias = aliasByOrigIdx.get(msg.from)
    if (!fromAlias) continue

    const fn = functions[msg.fnId] || null
    const effectiveKind = msg.kind || fn?.kind
    const isStd = msg.kind === 'std' || fn?.kind === 'std'

    let toAlias = aliasByOrigIdx.get(msg.to)
    if (!toAlias) {
      // Target was a filtered-out Table column: drop low-level std/helper steps,
      // and keep main custom steps (event/new) as self-calls on the calling Codeunit.
      if (isStd || effectiveKind === 'helper') continue
      if (effectiveKind !== 'new' && effectiveKind !== 'event') continue
      toAlias = fromAlias
    }

    const hasVar = Boolean(fn?.inputs?.some(i => i.isVar))
    const clickable = isClickableFn(fn)
    const arrow = isStd ? '-->>' : '->>'

    const parts = []
    parts.push(msg.label || fn?.name || '')
    if (hasVar) parts.push('[var]')
    if (clickable) parts.push('↗')

    const text = escapeSeqLabel(parts.join(' '))
    lines.push(`  ${fromAlias}${arrow}${toAlias}: ${text}`)

    messageMeta.push({
      msg,
      fn,
      tone: kindTone(msg.kind || fn?.kind),
      isStd,
      hasVar,
      clickable,
    })
  }

  return {
    code: lines.join('\n'),
    participantMeta,
    messageMeta,
  }
}

/**
 * Step 5 · Recursive control-flow graph (`flowchart TD`) for a function's `cfg`.
 * Returns `{ code, nodeMeta }` where `nodeMeta` maps synthetic ID (`cf_0`, ...)
 * to `{ node, child, clickable, isStd }`.
 */
export function buildCodeFlowMermaid (nodes = [], functions = {}, isDark = false) {
  const list = Array.isArray(nodes) ? nodes : []
  if (list.length === 0) {
    return { code: '', nodeMeta: new Map() }
  }

  const p = getTonePalette(isDark)
  const lines = ['flowchart TD']
  const nodeMeta = new Map()
  const linkStyles = []
  let nextId = 0
  let edgeIdx = 0

  function alloc (meta) {
    const id = `cf_${nextId}`
    nextId += 1
    nodeMeta.set(id, meta)
    return id
  }

  function addEdge (fromId, toId, label = '') {
    const arrow = label ? `-->|"${escapeFlowLabel(label)}"|` : '-->'
    lines.push(`  ${fromId} ${arrow} ${toId}`)
    linkStyles.push(`  linkStyle ${edgeIdx} stroke:${p.line},stroke-width:1.8px,color:${p.text}`)
    edgeIdx += 1
  }

  function connectExits (exits, toId) {
    for (const exit of exits) {
      addEdge(exit.fromId, toId, exit.label)
    }
  }

  /**
   * Emits a sequence of CFG nodes and returns the continuing exit descriptors
   * (`{ fromId, label }[]`) that should connect to the next common statement.
   * Nodes of type `exit`, `error`, and `end` terminate their branch.
   */
  function emitSequence (seq, incomingExits = []) {
    let openExits = incomingExits

    for (const node of seq) {
      const child = node.fnId ? functions[node.fnId] || null : null
      const clickable = isClickableFn(child)
      const isStd = child?.kind === 'std'
      const id = alloc({ node, child, clickable, isStd })

      if (node.type === 'start') {
        const label = node.text || 'Start'
        lines.push(`  ${formatNodeShape(id, label, 'stadium')}:::start`)
      } else if (node.type === 'end') {
        const label = node.text || 'End'
        // Use a compact stadium for longer labels so double-circle stays readable.
        const shape = label.length <= 16 ? 'double-circle' : 'stadium'
        lines.push(`  ${formatNodeShape(id, label, shape)}:::endNode`)
      } else if (node.type === 'decision') {
        // Prefer author-supplied question text; display linked function name on the secondary line.
        const title = node.text || (child?.purpose ? `${child.purpose}?` : 'Decision?')
        const label = child
          ? `${title}\n${child.name}${clickable ? ' ↘' : ''}`
          : title
        const cls = isStd ? 'decisionStd' : 'decision'
        lines.push(`  ${formatNodeShape(id, label, 'diamond')}:::${cls}`)
      } else {
        const kindTag = node.type === 'error'
          ? 'ERROR / BLOCK'
          : node.type === 'exit'
            ? 'EXIT'
            : 'PROCESS'
        const mainText = node.text || child?.purpose || kindTag
        const labelLines = [kindTag, mainText]
        if (child?.name) labelLines.push(`${child.name}${clickable ? ' ↘' : ''}`)
        const shape = node.type === 'exit' ? 'stadium' : 'rect'
        const tone = child ? kindTone(child.kind) : ''
        const cls = node.type === 'error'
          ? (isStd ? 'errorStd' : 'error')
          : node.type === 'exit'
            ? 'exit'
            : isStd
              ? 'linkedStd'
              : clickable
                ? `linked_${tone || 'sky'}`
                : 'process'
        lines.push(`  ${formatNodeShape(id, labelLines.join('\n'), shape)}:::${cls}`)
      }

      if (openExits.length > 0) {
        connectExits(openExits, id)
      }

      if (node.type === 'decision') {
        const noBranch = Array.isArray(node.noBranch) ? node.noBranch : []
        const yesBranch = Array.isArray(node.yesBranch) ? node.yesBranch : []
        const nextExits = []

        if (noBranch.length > 0) {
          nextExits.push(...emitSequence(noBranch, [{ fromId: id, label: 'No' }]))
        } else {
          nextExits.push({ fromId: id, label: 'No' })
        }

        if (yesBranch.length > 0) {
          nextExits.push(...emitSequence(yesBranch, [{ fromId: id, label: 'Yes' }]))
        } else {
          nextExits.push({ fromId: id, label: 'Yes' })
        }

        openExits = nextExits
      } else if (node.type === 'exit' || node.type === 'error' || node.type === 'end') {
        openExits = []
      } else {
        openExits = [{ fromId: id, label: '' }]
      }
    }

    return openExits
  }

  emitSequence(list)

  lines.push(
    ...linkStyles,
    `  classDef start fill:${p.text},stroke:${p.text},stroke-width:1.5px,color:${isDark ? '#0f172a' : '#ffffff'}`,
    `  classDef endNode fill:${p.emeraldBg},stroke:${p.emeraldLine},stroke-width:2px,color:${p.emerald}`,
    `  classDef decision fill:${p.amberBg},stroke:${p.amberBorder},stroke-width:2px,color:${p.text}`,
    `  classDef decisionStd fill:${p.surface},stroke:${p.border},stroke-width:1.5px,stroke-dasharray:6 4,color:${p.muted}`,
    `  classDef process fill:${p.surface},stroke:${p.border},stroke-width:1.5px,color:${p.text}`,
    `  classDef linked_sky fill:${p.skyBg},stroke:${p.sky},stroke-width:1.8px,color:${p.text}`,
    `  classDef linked_indigo fill:${p.indigoBg},stroke:${p.indigo},stroke-width:1.8px,color:${p.text}`,
    `  classDef linked_emerald fill:${p.emeraldBg},stroke:${p.emeraldLine},stroke-width:1.8px,color:${p.text}`,
    `  classDef linked_cyan fill:${p.cyanBg},stroke:${p.cyanBorder},stroke-width:1.8px,color:${p.text}`,
    `  classDef linked_amber fill:${p.amberBg},stroke:${p.amberBorder},stroke-width:1.8px,color:${p.text}`,
    `  classDef linkedStd fill:${p.surface},stroke:${p.border},stroke-width:1.5px,stroke-dasharray:5 4,color:${p.muted}`,
    `  classDef error fill:${p.roseBg},stroke:${p.roseLine},stroke-width:1.8px,color:${p.rose}`,
    `  classDef errorStd fill:${p.roseBg},stroke:${p.roseLine},stroke-width:1.8px,stroke-dasharray:5 4,color:${p.rose}`,
    `  classDef exit fill:${p.emeraldBg},stroke:${p.emeraldLine},stroke-width:1.6px,color:${p.emerald}`,
  )

  return {
    code: lines.join('\n'),
    nodeMeta,
  }
}

/**
 * Finds the Mermaid flowchart `<g class="node">` elements mapped to their
 * synthetic node IDs (`bf_0`, `cf_2`, ...).
 */
export function findFlowchartNodeElements (svgEl, nodeMeta) {
  const matches = []
  if (!svgEl || !nodeMeta?.size) return matches

  for (const el of svgEl.querySelectorAll('g.node')) {
    const dataId = el.getAttribute('data-id')
    if (dataId && nodeMeta.has(dataId)) {
      matches.push({ el, id: dataId, meta: nodeMeta.get(dataId) })
      continue
    }
    const domId = el.getAttribute('id') || ''
    for (const key of nodeMeta.keys()) {
      // Mermaid flowchart DOM IDs follow the pattern `flowchart-<id>-<num>`.
      if (domId.includes(`-${key}-`) || domId.endsWith(`-${key}`)) {
        matches.push({ el, id: key, meta: nodeMeta.get(key) })
        break
      }
    }
  }
  return matches
}
