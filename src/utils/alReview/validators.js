/**
 * Validation for every part of a review bundle.
 * Each validator returns `{ ok: true }` or `{ ok: false, error }`.
 */
import { BUNDLE_KEYS, BUSINESS_NODE_TYPES, SCOPE_CATEGORY_TYPES } from './constants'

const ok = () => ({ ok: true })
const fail = error => ({ ok: false, error })
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const hasKey = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)

export function validateTask (task) {
  return isObject(task) ? ok() : fail('Value must be a JSON object.')
}

export function validateScope (data) {
  if (!isObject(data)) return fail('Value must be a JSON object.')
  if (!Array.isArray(data.groups) || data.groups.length === 0) return fail('Missing or empty "groups" array.')

  for (const group of data.groups) {
    if (!isObject(group)) return fail('Each group must be a JSON object.')
    if (!group.type || !SCOPE_CATEGORY_TYPES[group.type]) {
      const allowed = Object.keys(SCOPE_CATEGORY_TYPES).join(', ')
      return fail(`Invalid scope group type "${group.type}". Allowed: ${allowed}.`)
    }
    if (!Array.isArray(group.items)) {
      return fail(`Scope group "${group.type}" is missing "items" array.`)
    }
    for (const item of group.items) {
      if (!isObject(item) || typeof item.name !== 'string' || !item.name.trim()) {
        return fail(`Each item in scope group "${group.type}" must include a non-empty "name".`)
      }
    }
  }
  return ok()
}

export function validateBusiness (data) {
  if (!isObject(data)) return fail('Value must be a JSON object.')
  if (!Array.isArray(data.nodes) || data.nodes.length === 0) return fail('Missing or empty "nodes" array.')
  if (!Array.isArray(data.edges)) return fail('Missing "edges" array (may be empty []).')

  const ids = new Set()
  for (const node of data.nodes) {
    if (!node?.id || !node.label) return fail('Each node must include "id" and "label".')
    if (ids.has(node.id)) return fail(`Duplicate node id: "${node.id}".`)
    if (node.type && !BUSINESS_NODE_TYPES.includes(node.type)) {
      return fail(`Invalid type "${node.type}" on node "${node.id}".`)
    }
    ids.add(node.id)
  }
  for (const edge of data.edges) {
    if (!edge || !ids.has(edge.from) || !ids.has(edge.to)) {
      return fail(`Edge references unknown node: "${edge?.from}" -> "${edge?.to}".`)
    }
  }
  return ok()
}

export function validateFlows (data) {
  if (!isObject(data)) return fail('Value must be a JSON object.')
  if (!Array.isArray(data.flows) || data.flows.length === 0) return fail('Missing or empty "flows" array.')
  if (!isObject(data.functions)) return fail('Missing "functions" object.')

  for (const flow of data.flows) {
    if (!flow?.id || !flow.tabLabel) return fail('Each flow requires "id" and "tabLabel".')
    if (!Array.isArray(flow.participants) || flow.participants.length === 0) {
      return fail(`Flow "${flow.id}" is missing "participants".`)
    }
    if (!Array.isArray(flow.messages)) return fail(`Flow "${flow.id}" is missing "messages".`)

    const count = flow.participants.length
    const inRange = idx => typeof idx === 'number' && idx >= 0 && idx < count
    for (const msg of flow.messages) {
      if (!msg?.fnId || !data.functions[msg.fnId]) {
        return fail(`Flow "${flow.id}" references missing fnId "${msg?.fnId}" in "functions".`)
      }
      if (!inRange(msg.from) || !inRange(msg.to)) {
        return fail(`Message "${msg.label || msg.id}" has out-of-range from/to index.`)
      }
    }
  }
  return ok()
}

const SECTION_VALIDATORS = {
  task: validateTask,
  step1_scope: validateScope,
  step1_business: validateBusiness,
  step2_4_5_flows: validateFlows,
}

/**
 * Validates a full or partial bundle.
 * @returns {{ ok: true, keys: string[] } | { ok: false, error: string }}
 */
export function validateBundle (bundle) {
  if (!isObject(bundle)) return fail('Payload must be a JSON object.')

  const keys = BUNDLE_KEYS.map(k => k.key).filter(key => hasKey(bundle, key))
  if (keys.length === 0) {
    const supported = BUNDLE_KEYS.map(k => `"${k.key}"`).join(', ')
    return fail(`No recognized keys found. Supported: ${supported}.`)
  }

  for (const key of keys) {
    const result = SECTION_VALIDATORS[key](bundle[key])
    if (!result.ok) return fail(`[${key}] ${result.error}`)
  }
  return { ok: true, keys }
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
