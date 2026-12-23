/**
 * Pure builder that turns a Sequence flow (`participants[]` + `messages[]`)
 * into a hierarchical call tree for Step 3 (Sequence Treeview).
 *
 * Keeps the same main-flow filtering rules as `buildSequenceMermaid`:
 * excludes `table` participants (unless all are tables), drops low-level
 * `std`/`helper` steps targeting tables, and remaps `new`/`event` table calls
 * to self-calls on the calling Codeunit.
 */
import {
  isClickableFn,
  kindTone,
  PARTICIPANT_KINDS,
  resolveParticipantKind,
} from './constants'

const KIND_SHORT_LABELS = {
  event: 'Event',
  new: 'New',
  helper: 'Helper',
  std: 'Std',
}

/** Recursively collects all `fnId` strings referenced in a function's `cfg`. */
function collectCfgFnIds (cfgNodes, out = new Set()) {
  if (!Array.isArray(cfgNodes)) return out
  for (const node of cfgNodes) {
    if (!node || typeof node !== 'object') continue
    if (typeof node.fnId === 'string' && node.fnId.trim()) {
      out.add(node.fnId.trim())
    }
    if (Array.isArray(node.yesBranch)) collectCfgFnIds(node.yesBranch, out)
    if (Array.isArray(node.noBranch)) collectCfgFnIds(node.noBranch, out)
  }
  return out
}

function getLineage (node) {
  const path = []
  let curr = node
  while (curr) {
    path.push(curr)
    curr = curr.parent
  }
  path.reverse()
  return path
}

function isDescendant (candidate, ancestor) {
  let curr = candidate?.parent || null
  while (curr) {
    if (curr === ancestor) return true
    curr = curr.parent
  }
  return false
}

/**
 * Step 3 · Sequence Call Tree builder.
 * @param {object} flow Flow object from `step2_4_5_flows.flows[]`.
 * @param {Record<string, object>} functions Function catalog from `step2_4_5_flows.functions`.
 * @returns {{ roots: object[], participantMeta: object[], stepCount: number, expandableIds: string[] }}
 */
export function buildSequenceTree (flow, functions = {}) {
  const rawParticipants = Array.isArray(flow?.participants) ? flow.participants : []
  const messages = Array.isArray(flow?.messages) ? flow.messages : []

  const classified = rawParticipants.map((p, origIdx) => {
    const kind = resolveParticipantKind(p)
    const kindMeta = PARTICIPANT_KINDS[kind] || PARTICIPANT_KINDS.other
    return {
      origIdx,
      id: p.id,
      name: p.name || `p${origIdx}`,
      sub: p.sub || '',
      kind,
      tone: kindMeta.tone,
      muted: Boolean(kindMeta.muted),
    }
  })

  const nonTable = classified.filter(entry => entry.kind !== 'table')
  const kept = nonTable.length > 0 ? nonTable : classified
  const participantByOrigIdx = new Map(kept.map(entry => [entry.origIdx, entry]))

  const nodes = []
  const nodeByMsgId = new Map()
  const usedIds = new Set()

  messages.forEach((msg, idx) => {
    const fromParticipant = participantByOrigIdx.get(msg?.from)
    if (!fromParticipant) return

    const fn = functions[msg.fnId] || null
    const effectiveKind = msg.kind || fn?.kind || 'new'
    const isStd = msg.kind === 'std' || fn?.kind === 'std'

    let toParticipant = participantByOrigIdx.get(msg.to)
    if (!toParticipant) {
      // Target was a filtered-out Table column: drop low-level std/helper steps,
      // and keep main custom steps (event/new) as self-calls on the calling Codeunit.
      if (isStd || effectiveKind === 'helper') return
      if (effectiveKind !== 'new' && effectiveKind !== 'event') return
      toParticipant = fromParticipant
    }

    const rawId = typeof msg.id === 'string' ? msg.id.trim() : ''
    let id = rawId && !usedIds.has(rawId) ? rawId : `seq_${idx}`
    while (usedIds.has(id)) {
      id = `${id}_${nodes.length}`
    }
    usedIds.add(id)

    const node = {
      id,
      msg,
      fn,
      label: msg.label || fn?.name || msg.fnId || 'Step',
      note: msg.note || '',
      effectiveKind,
      kindLabel: KIND_SHORT_LABELS[effectiveKind] || effectiveKind,
      tone: kindTone(effectiveKind),
      isStd,
      hasVar: Boolean(fn?.inputs?.some(i => i.isVar)),
      clickable: isClickableFn(fn),
      fromParticipant,
      toParticipant,
      fromIdx: fromParticipant.origIdx,
      toIdx: toParticipant.origIdx,
      isSelf: fromParticipant.origIdx === toParticipant.origIdx,
      cfgFnIds: collectCfgFnIds(fn?.cfg),
      parent: null,
      depth: 0,
      descendantCount: 0,
      children: [],
    }

    nodes.push(node)
    if (rawId && !nodeByMsgId.has(rawId)) {
      nodeByMsgId.set(rawId, node)
    }
  })

  const roots = []
  let openStack = []

  function attachAsRoot (node) {
    roots.push(node)
    openStack = [node]
  }

  function attachToParent (node, parent, nextStack) {
    parent.children.push(node)
    node.parent = parent
    openStack = nextStack
  }

  for (const node of nodes) {
    const { msg } = node
    let resolved = false

    // 1. Explicit `msg.parentId`
    if (msg.parentId === null) {
      attachAsRoot(node)
      resolved = true
    } else if (typeof msg.parentId === 'string' && msg.parentId.trim()) {
      const explicitParent = nodeByMsgId.get(msg.parentId.trim())
      if (explicitParent && explicitParent !== node && !isDescendant(explicitParent, node)) {
        attachToParent(node, explicitParent, [...getLineage(explicitParent), node])
        resolved = true
      }
    }

    // 2. CFG-guided inference: deepest open frame whose `cfg` references this `fnId`.
    if (!resolved && msg.fnId) {
      for (let i = openStack.length - 1; i >= 0; i -= 1) {
        const frame = openStack[i]
        if (frame.cfgFnIds.has(msg.fnId)) {
          attachToParent(node, frame, [...openStack.slice(0, i + 1), node])
          resolved = true
          break
        }
      }
    }

    // 3. Participant call-stack inference: deepest open frame whose callee matches this caller.
    // Consecutive self-calls on the same participant become siblings under the enclosing call.
    if (!resolved) {
      for (let i = openStack.length - 1; i >= 0; i -= 1) {
        const frame = openStack[i]
        if (frame.toIdx === node.fromIdx && !(frame.isSelf && node.isSelf)) {
          attachToParent(node, frame, [...openStack.slice(0, i + 1), node])
          resolved = true
          break
        }
      }
    }

    if (!resolved) {
      attachAsRoot(node)
    }
  }

  const expandableIds = []

  function finalize (list, depth) {
    let total = 0
    for (const node of list) {
      node.depth = depth
      if (node.children.length > 0) {
        expandableIds.push(node.id)
        node.descendantCount = finalize(node.children, depth + 1)
      } else {
        node.descendantCount = 0
      }
      // Strip internal back-reference and Set so the returned tree is plain and JSON-serializable.
      delete node.parent
      delete node.cfgFnIds
      total += 1 + node.descendantCount
    }
    return total
  }

  finalize(roots, 0)

  return {
    roots,
    participantMeta: kept,
    stepCount: nodes.length,
    expandableIds,
  }
}
