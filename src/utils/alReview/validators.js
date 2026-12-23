/**
 * Validation for every part of a review bundle.
 * Each validator returns `{ ok: true }` or `{ ok: false, error }` with exact JSON path errors.
 */
import {
  ALL_BUNDLE_KEYS,
  BUNDLE_KEYS,
  BUSINESS_NODE_TYPES,
  CFG_NODE_TYPES,
  SCOPE_CATEGORY_TYPES,
} from './constants'

const ok = () => ({ ok: true })
const fail = (path, message) => ({ ok: false, error: path ? `${path}: ${message}` : message })
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isNonEmptyString = value => typeof value === 'string' && value.trim().length > 0
const hasKey = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)

const SCOPE_ARRAY_FIELDS = ['keys', 'fields', 'actions', 'triggers', 'events', 'details', 'changes', 'files']

export function validateTask (task, path = 'task') {
  if (!isObject(task)) return fail(path, 'Value must be a JSON object.')

  for (const field of ['taskId', 'revision', 'title']) {
    if (hasKey(task, field) && task[field] !== undefined && !isNonEmptyString(task[field])) {
      return fail(`${path}.${field}`, 'Must be a non-empty string.')
    }
  }
  for (const field of ['badge', 'meta']) {
    if (hasKey(task, field) && task[field] !== undefined && typeof task[field] !== 'string') {
      return fail(`${path}.${field}`, 'Must be a string.')
    }
  }
  return ok()
}

export function validateScope (data, path = 'step1_scope') {
  if (!isObject(data)) return fail(path, 'Value must be a JSON object.')
  if (!Array.isArray(data.groups) || data.groups.length === 0) {
    return fail(`${path}.groups`, 'Missing or empty "groups" array.')
  }

  for (let gIdx = 0; gIdx < data.groups.length; gIdx += 1) {
    const group = data.groups[gIdx]
    const groupPath = `${path}.groups[${gIdx}]`
    if (!isObject(group)) return fail(groupPath, 'Each group must be a JSON object.')
    if (!isNonEmptyString(group.type) || !SCOPE_CATEGORY_TYPES[group.type]) {
      const allowed = Object.keys(SCOPE_CATEGORY_TYPES).join(', ')
      return fail(`${groupPath}.type`, `Invalid scope group type "${group.type}". Allowed: ${allowed}.`)
    }
    if (!Array.isArray(group.items)) {
      return fail(`${groupPath}.items`, 'Must be an array.')
    }
    for (let iIdx = 0; iIdx < group.items.length; iIdx += 1) {
      const item = group.items[iIdx]
      const itemPath = `${groupPath}.items[${iIdx}]`
      if (!isObject(item)) return fail(itemPath, 'Each item must be a JSON object.')
      if (!isNonEmptyString(item.name)) {
        return fail(`${itemPath}.name`, 'Must be a non-empty string.')
      }
      for (const field of SCOPE_ARRAY_FIELDS) {
        if (hasKey(item, field) && item[field] !== undefined && !Array.isArray(item[field])) {
          return fail(`${itemPath}.${field}`, 'Must be an array when provided.')
        }
      }
      if (Array.isArray(item.files)) {
        for (let fIdx = 0; fIdx < item.files.length; fIdx += 1) {
          if (!isObject(item.files[fIdx])) {
            return fail(`${itemPath}.files[${fIdx}]`, 'Must be a JSON object.')
          }
        }
      }
    }
  }
  return ok()
}

export function validateBusiness (data, path = 'step1_business') {
  if (!isObject(data)) return fail(path, 'Value must be a JSON object.')
  if (!Array.isArray(data.nodes) || data.nodes.length === 0) {
    return fail(`${path}.nodes`, 'Missing or empty "nodes" array.')
  }
  if (!Array.isArray(data.edges)) {
    return fail(`${path}.edges`, 'Missing "edges" array (may be empty []).')
  }

  const ids = new Set()
  for (let idx = 0; idx < data.nodes.length; idx += 1) {
    const node = data.nodes[idx]
    const nodePath = `${path}.nodes[${idx}]`
    if (!isObject(node)) return fail(nodePath, 'Each node must be a JSON object.')
    if (!isNonEmptyString(node.id)) return fail(`${nodePath}.id`, 'Must be a non-empty string.')
    if (!isNonEmptyString(node.label)) return fail(`${nodePath}.label`, 'Must be a non-empty string.')
    if (ids.has(node.id)) return fail(`${nodePath}.id`, `Duplicate node id "${node.id}".`)
    if (hasKey(node, 'type') && node.type !== undefined && !BUSINESS_NODE_TYPES.includes(node.type)) {
      return fail(`${nodePath}.type`, `Invalid type "${node.type}". Allowed: ${BUSINESS_NODE_TYPES.join(', ')}.`)
    }
    if (hasKey(node, 'sub') && node.sub !== undefined && typeof node.sub !== 'string') {
      return fail(`${nodePath}.sub`, 'Must be a string.')
    }
    ids.add(node.id)
  }
  for (let idx = 0; idx < data.edges.length; idx += 1) {
    const edge = data.edges[idx]
    const edgePath = `${path}.edges[${idx}]`
    if (!isObject(edge)) return fail(edgePath, 'Each edge must be a JSON object.')
    if (!ids.has(edge.from)) {
      return fail(`${edgePath}.from`, `References unknown node id "${edge.from}".`)
    }
    if (!ids.has(edge.to)) {
      return fail(`${edgePath}.to`, `References unknown node id "${edge.to}".`)
    }
  }
  return ok()
}

function validateIoList (list, path) {
  if (!Array.isArray(list)) return fail(path, 'Must be an array.')
  for (let idx = 0; idx < list.length; idx += 1) {
    const entry = list[idx]
    const entryPath = `${path}[${idx}]`
    if (!isObject(entry)) return fail(entryPath, 'Must be a JSON object.')
    if (!isNonEmptyString(entry.name)) return fail(`${entryPath}.name`, 'Must be a non-empty string.')
    if (hasKey(entry, 'type') && entry.type !== undefined && typeof entry.type !== 'string') {
      return fail(`${entryPath}.type`, 'Must be a string.')
    }
    if (hasKey(entry, 'note') && entry.note !== undefined && typeof entry.note !== 'string') {
      return fail(`${entryPath}.note`, 'Must be a string.')
    }
    if (hasKey(entry, 'isVar') && entry.isVar !== undefined && typeof entry.isVar !== 'boolean') {
      return fail(`${entryPath}.isVar`, 'Must be a boolean.')
    }
  }
  return ok()
}

function validateCfgNodes (nodes, path, functions) {
  if (!Array.isArray(nodes)) return fail(path, 'Must be an array.')
  for (let idx = 0; idx < nodes.length; idx += 1) {
    const node = nodes[idx]
    const nodePath = `${path}[${idx}]`
    if (!isObject(node)) return fail(nodePath, 'Must be a JSON object.')
    if (hasKey(node, 'type') && node.type !== undefined && !CFG_NODE_TYPES.includes(node.type)) {
      return fail(`${nodePath}.type`, `Invalid CFG node type "${node.type}". Allowed: ${CFG_NODE_TYPES.join(', ')}.`)
    }
    if (hasKey(node, 'text') && node.text !== undefined && typeof node.text !== 'string') {
      return fail(`${nodePath}.text`, 'Must be a string.')
    }
    if (hasKey(node, 'fnId') && node.fnId !== undefined && node.fnId !== null && node.fnId !== '') {
      if (typeof node.fnId !== 'string' || !hasKey(functions, node.fnId)) {
        return fail(`${nodePath}.fnId`, `References unknown function "${node.fnId}".`)
      }
    }
    for (const branchKey of ['yesBranch', 'noBranch']) {
      if (hasKey(node, branchKey) && node[branchKey] !== undefined) {
        const res = validateCfgNodes(node[branchKey], `${nodePath}.${branchKey}`, functions)
        if (!res.ok) return res
      }
    }
  }
  return ok()
}

export function validateFlows (data, path = 'step2_4_5_flows') {
  if (!isObject(data)) return fail(path, 'Value must be a JSON object.')
  if (!Array.isArray(data.flows) || data.flows.length === 0) {
    return fail(`${path}.flows`, 'Missing or empty "flows" array.')
  }
  if (!isObject(data.functions)) {
    return fail(`${path}.functions`, 'Missing "functions" object.')
  }

  for (const [fnKey, fn] of Object.entries(data.functions)) {
    const fnPath = `${path}.functions.${fnKey}`
    if (!isObject(fn)) return fail(fnPath, 'Each function entry must be a JSON object.')
    if (hasKey(fn, 'inputs') && fn.inputs !== undefined) {
      const res = validateIoList(fn.inputs, `${fnPath}.inputs`)
      if (!res.ok) return res
    }
    if (hasKey(fn, 'outputs') && fn.outputs !== undefined) {
      const res = validateIoList(fn.outputs, `${fnPath}.outputs`)
      if (!res.ok) return res
    }
    if (hasKey(fn, 'alCode') && fn.alCode !== undefined && typeof fn.alCode !== 'string') {
      return fail(`${fnPath}.alCode`, 'Must be a string.')
    }
    if (hasKey(fn, 'hasCommit') && fn.hasCommit !== undefined && typeof fn.hasCommit !== 'boolean') {
      return fail(`${fnPath}.hasCommit`, 'Must be a boolean.')
    }
    if (hasKey(fn, 'commitWarning') && fn.commitWarning !== undefined && typeof fn.commitWarning !== 'string') {
      return fail(`${fnPath}.commitWarning`, 'Must be a string.')
    }
    if (hasKey(fn, 'cfg') && fn.cfg !== undefined) {
      const res = validateCfgNodes(fn.cfg, `${fnPath}.cfg`, data.functions)
      if (!res.ok) return res
    }
  }

  const flowIds = new Set()
  for (let fIdx = 0; fIdx < data.flows.length; fIdx += 1) {
    const flow = data.flows[fIdx]
    const flowPath = `${path}.flows[${fIdx}]`
    if (!isObject(flow)) return fail(flowPath, 'Each flow must be a JSON object.')
    if (!isNonEmptyString(flow.id)) return fail(`${flowPath}.id`, 'Must be a non-empty string.')
    if (flowIds.has(flow.id)) return fail(`${flowPath}.id`, `Duplicate flow id "${flow.id}".`)
    flowIds.add(flow.id)

    if (!isNonEmptyString(flow.tabLabel)) return fail(`${flowPath}.tabLabel`, 'Must be a non-empty string.')
    if (!Array.isArray(flow.participants) || flow.participants.length === 0) {
      return fail(`${flowPath}.participants`, 'Missing or empty "participants" array.')
    }
    for (let pIdx = 0; pIdx < flow.participants.length; pIdx += 1) {
      const participant = flow.participants[pIdx]
      const pPath = `${flowPath}.participants[${pIdx}]`
      if (!isObject(participant) || !isNonEmptyString(participant.name)) {
        return fail(`${pPath}.name`, 'Each participant must be an object with a non-empty "name".')
      }
    }
    if (!Array.isArray(flow.messages)) {
      return fail(`${flowPath}.messages`, 'Must be an array.')
    }

    const count = flow.participants.length
    const inRange = idx => Number.isInteger(idx) && idx >= 0 && idx < count
    const msgIds = new Set(flow.messages.map(m => m?.id).filter(isNonEmptyString))
    for (let mIdx = 0; mIdx < flow.messages.length; mIdx += 1) {
      const msg = flow.messages[mIdx]
      const mPath = `${flowPath}.messages[${mIdx}]`
      if (!isObject(msg)) return fail(mPath, 'Each message must be a JSON object.')
      if (!isNonEmptyString(msg.fnId) || !hasKey(data.functions, msg.fnId)) {
        return fail(`${mPath}.fnId`, `References unknown function "${msg.fnId}".`)
      }
      if (!inRange(msg.from)) {
        return fail(`${mPath}.from`, `Must be an integer in [0, ${count - 1}], got ${JSON.stringify(msg.from)}.`)
      }
      if (!inRange(msg.to)) {
        return fail(`${mPath}.to`, `Must be an integer in [0, ${count - 1}], got ${JSON.stringify(msg.to)}.`)
      }
      if (hasKey(msg, 'parentId') && msg.parentId !== undefined && msg.parentId !== null) {
        if (!isNonEmptyString(msg.parentId)) {
          return fail(`${mPath}.parentId`, 'Must be a non-empty string.')
        }
        if (isNonEmptyString(msg.id) && msg.parentId === msg.id) {
          return fail(`${mPath}.parentId`, 'Cannot reference itself.')
        }
        if (!msgIds.has(msg.parentId)) {
          return fail(`${mPath}.parentId`, `References unknown message id "${msg.parentId}".`)
        }
      }
    }
  }
  return ok()
}

const SECTION_VALIDATORS = {
  task: validateTask,
  step1_business: validateBusiness,
  step1_scope: validateScope,
  step2_4_5_flows: validateFlows,
}

/**
 * Validates a full or partial bundle.
 * @param {unknown} bundle
 * @param {{ requireAll?: boolean }} [options]
 * @returns {{ ok: true, keys: string[] } | { ok: false, error: string }}
 */
export function validateBundle (bundle, { requireAll = false } = {}) {
  if (!isObject(bundle)) return fail('', 'Payload must be a JSON object.')

  const keys = ALL_BUNDLE_KEYS.filter(key => hasKey(bundle, key))
  if (keys.length === 0) {
    const supported = ALL_BUNDLE_KEYS.map(k => `"${k}"`).join(', ')
    return fail('', `No recognized keys found. Supported: ${supported}.`)
  }

  if (requireAll) {
    const missing = ALL_BUNDLE_KEYS.filter(key => !hasKey(bundle, key))
    if (missing.length > 0) {
      return fail('', `Open task requires all 4 keys. Missing: ${missing.join(', ')}.`)
    }
  }

  for (const key of keys) {
    const result = SECTION_VALIDATORS[key](bundle[key], key)
    if (!result.ok) return result
  }
  return { ok: true, keys }
}

/** Validates a complete 4-key snapshot before committing to state. */
export function validateFullSnapshot (bundle) {
  return validateBundle(bundle, { requireAll: true })
}

/** Keys of BUNDLE_KEYS present in a JSON string (for the live "detected keys" bar). */
export function detectBundleKeys (jsonText) {
  try {
    const parsed = JSON.parse(jsonText)
    if (!isObject(parsed)) return []
    return BUNDLE_KEYS.map(k => k.key).filter(key => hasKey(parsed, key))
  } catch {
    return []
  }
}
