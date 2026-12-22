/**
 * State for the AL Task Review Studio page.
 *
 * Module-level singleton (same pattern as useToast): every component that calls
 * useAlReviewStore() shares one reactive state. The active bundle, identity
 * (`taskId` + `revision`), checklist, and review outcome are stored together in
 * a single versioned localStorage record (`al_review_session_v2`) so writes are
 * atomic and never mix progress across tasks or revisions.
 */
import { computed, reactive } from 'vue'
import { createDefaultBundle } from '@/data/alReview/defaultBundle'
import {
  ALL_BUNDLE_KEYS,
  CHECKLIST_ITEMS,
  REVIEW_OUTCOME_MAP,
  SNAPSHOT_STORAGE_KEY,
  SNAPSHOT_VERSION,
  STORAGE_KEYS,
} from '@/utils/alReview/constants'
import {
  validateBundle,
  validateBusiness,
  validateFlows,
  validateFullSnapshot,
  validateScope,
  validateTask,
} from '@/utils/alReview/validators'

const STEP_IDS_BY_SECTION = {
  step1_business: ['s1'],
  step1_scope: ['s0'],
  step2_4_5_flows: ['s2', 's4', 's5'],
}

const CHART_SECTIONS = ['step1_business', 'step1_scope', 'step2_4_5_flows']

function cloneJson (value) {
  return JSON.parse(JSON.stringify(value))
}

function stableStringify (value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`
}

function shortHash (input) {
  let hash = 0x81_1c_9d_c5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01_00_01_93)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function bundleHash (bundle) {
  return shortHash(stableStringify(bundle))
}

function sectionEqual (a, b) {
  return stableStringify(a) === stableStringify(b)
}

function resolveIdentity (bundle, { fallbackHash = '' } = {}) {
  const rawTaskId = typeof bundle?.task?.taskId === 'string' ? bundle.task.taskId.trim() : ''
  const rawRevision = typeof bundle?.task?.revision === 'string' ? bundle.task.revision.trim() : ''
  const hash = fallbackHash || bundleHash(bundle)
  const isLocal = !rawTaskId || !rawRevision
  return {
    taskId: rawTaskId || `local-${hash}`,
    revision: rawRevision || `rev-${hash}`,
    isLocal,
  }
}

function createFreshReview () {
  return {
    checkedSteps: {},
    outcome: 'pending',
    findings: '',
    evidenceUrl: '',
  }
}

function normalizeReview (review) {
  const checked = {}
  if (review?.checkedSteps && typeof review.checkedSteps === 'object' && !Array.isArray(review.checkedSteps)) {
    for (const item of CHECKLIST_ITEMS) {
      if (review.checkedSteps[item.id]) checked[item.id] = true
    }
  }
  const outcome = REVIEW_OUTCOME_MAP[review?.outcome] ? review.outcome : 'pending'
  return {
    checkedSteps: checked,
    outcome,
    findings: typeof review?.findings === 'string' ? review.findings : '',
    evidenceUrl: typeof review?.evidenceUrl === 'string' ? review.evidenceUrl : '',
  }
}

function readLegacyJson (key, validate) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!validate || validate(parsed).ok) return parsed
  } catch {
    // Ignore corrupt or unavailable storage.
  }
  return null
}

function readSnapshot () {
  try {
    const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.version !== SNAPSHOT_VERSION || !parsed.bundle || !parsed.identity) return null
    const check = validateFullSnapshot(parsed.bundle)
    if (!check.ok) return null
    return {
      version: SNAPSHOT_VERSION,
      identity: {
        taskId: String(parsed.identity.taskId || ''),
        revision: String(parsed.identity.revision || ''),
        isLocal: Boolean(parsed.identity.isLocal),
      },
      bundle: parsed.bundle,
      review: normalizeReview(parsed.review),
    }
  } catch {
    return null
  }
}

function writeSnapshot (snapshot) {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot))
    return { ok: true }
  } catch (error_) {
    return {
      ok: false,
      error: `Không thể lưu vào localStorage (${error_?.message || 'storage unavailable'}). Phiên hiện tại chỉ tồn tại trong bộ nhớ — hãy tải JSON để sao lưu.`,
    }
  }
}

function buildSnapshotFromState (s) {
  return {
    version: SNAPSHOT_VERSION,
    identity: { ...s.identity },
    bundle: {
      task: s.task,
      step1_business: s.business,
      step1_scope: s.scope,
      step2_4_5_flows: { flows: s.flows, functions: s.functions },
    },
    review: {
      checkedSteps: { ...s.checkedSteps },
      outcome: s.outcome,
      findings: s.findings,
      evidenceUrl: s.evidenceUrl,
    },
  }
}

function loadInitialState () {
  const saved = readSnapshot()
  if (saved) {
    return {
      identity: saved.identity,
      task: saved.bundle.task,
      business: saved.bundle.step1_business,
      scope: saved.bundle.step1_scope,
      flows: saved.bundle.step2_4_5_flows.flows,
      functions: saved.bundle.step2_4_5_flows.functions,
      activeFlowId: saved.bundle.step2_4_5_flows.flows[0].id,
      fnStack: [],
      checkedSteps: saved.review.checkedSteps,
      outcome: saved.review.outcome,
      findings: saved.review.findings,
      evidenceUrl: saved.review.evidenceUrl,
      sessionNonce: 0,
      storageWarning: '',
    }
  }

  // Recover valid legacy sections if present, starting fresh checklist & outcome.
  const defaults = createDefaultBundle()
  const legacyTask = readLegacyJson(STORAGE_KEYS.task, validateTask)
  const legacyBusiness = readLegacyJson(STORAGE_KEYS.business, validateBusiness)
  const legacyScope = readLegacyJson(STORAGE_KEYS.scope, validateScope)
  const legacyFlows = readLegacyJson(STORAGE_KEYS.flows, validateFlows)
  const hasAnyLegacy = Boolean(legacyTask || legacyBusiness || legacyScope || legacyFlows)

  const bundle = hasAnyLegacy
    ? {
        task: legacyTask?.title ? legacyTask : defaults.task,
        step1_business: legacyBusiness || defaults.step1_business,
        step1_scope: legacyScope || defaults.step1_scope,
        step2_4_5_flows: legacyFlows || defaults.step2_4_5_flows,
      }
    : defaults

  const fresh = createFreshReview()
  const identity = resolveIdentity(bundle)
  const writeResult = writeSnapshot({
    version: SNAPSHOT_VERSION,
    identity,
    bundle,
    review: fresh,
  })

  return {
    identity,
    task: bundle.task,
    business: bundle.step1_business,
    scope: bundle.step1_scope,
    flows: bundle.step2_4_5_flows.flows,
    functions: bundle.step2_4_5_flows.functions,
    activeFlowId: bundle.step2_4_5_flows.flows[0].id,
    fnStack: [],
    checkedSteps: fresh.checkedSteps,
    outcome: fresh.outcome,
    findings: fresh.findings,
    evidenceUrl: fresh.evidenceUrl,
    sessionNonce: 0,
    storageWarning: writeResult.ok ? '' : writeResult.error,
  }
}

let state = null

export function useAlReviewStore () {
  if (!state) state = reactive(loadInitialState())

  function persist () {
    const res = writeSnapshot(buildSnapshotFromState(state))
    state.storageWarning = res.ok ? '' : res.error
    return res
  }

  // ---- Derived -----------------------------------------------------------
  const activeFlow = computed(() => state.flows.find(f => f.id === state.activeFlowId) || state.flows[0])
  const selectedFnId = computed(() => state.fnStack.at(-1) ?? null)
  const selectedFn = computed(() => (selectedFnId.value ? state.functions[selectedFnId.value] : null))
  const progress = computed(() => {
    const done = CHECKLIST_ITEMS.filter(item => state.checkedSteps[item.id]).length
    return { done, total: CHECKLIST_ITEMS.length, percent: Math.round((done / CHECKLIST_ITEMS.length) * 100) }
  })
  const outcomeMeta = computed(() => REVIEW_OUTCOME_MAP[state.outcome] || REVIEW_OUTCOME_MAP.pending)

  // ---- Checklist & review outcome ----------------------------------------
  function toggleChecked (id) {
    state.checkedSteps[id] = !state.checkedSteps[id]
    persist()
  }

  function setOutcome (outcome) {
    if (!REVIEW_OUTCOME_MAP[outcome]) return
    state.outcome = outcome
    persist()
  }

  function setFindings (text) {
    state.findings = String(text ?? '')
    persist()
  }

  function setEvidenceUrl (url) {
    state.evidenceUrl = String(url ?? '')
    persist()
  }

  function setActiveFlow (flowId) {
    state.activeFlowId = flowId
  }

  // ---- Inspector navigation ---------------------------------------------
  function openFunction (fnId, { reset = false } = {}) {
    if (!state.functions[fnId]) return
    if (reset) {
      state.fnStack = [fnId]
      return
    }
    const idx = state.fnStack.indexOf(fnId)
    state.fnStack = idx === -1 ? [...state.fnStack, fnId] : state.fnStack.slice(0, idx + 1)
  }

  function goBack () {
    if (state.fnStack.length > 1) state.fnStack = state.fnStack.slice(0, -1)
  }

  function closeInspector () {
    state.fnStack = []
  }

  // ---- Import / export helpers -------------------------------------------
  function getCurrentBundle () {
    return cloneJson({
      task: state.task,
      step1_business: state.business,
      step1_scope: state.scope,
      step2_4_5_flows: { flows: state.flows, functions: state.functions },
    })
  }

  /**
   * Computes a validated import preview without mutating live state.
   * `mode`: `'open'` (requires all 4 keys) or `'update'` (1–4 keys merged into current task).
   */
  function previewImport (payload, mode = 'open') {
    const requireAll = mode === 'open'
    const validation = validateBundle(payload, { requireAll })
    if (!validation.ok) {
      const missingKeys = ALL_BUNDLE_KEYS.filter(key => !(payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, key)))
      return {
        ok: false,
        mode,
        error: validation.error,
        presentKeys: payload && typeof payload === 'object' && !Array.isArray(payload)
          ? ALL_BUNDLE_KEYS.filter(key => Object.prototype.hasOwnProperty.call(payload, key))
          : [],
        missingKeys,
        canSwitchToUpdate: requireAll && missingKeys.length > 0 && missingKeys.length < ALL_BUNDLE_KEYS.length && validateBundle(payload).ok,
      }
    }

    const currentBundle = getCurrentBundle()
    const keys = validation.keys
    const keptKeys = ALL_BUNDLE_KEYS.filter(key => !keys.includes(key))

    if (mode === 'open') {
      const candidate = cloneJson({
        task: payload.task,
        step1_business: payload.step1_business,
        step1_scope: payload.step1_scope,
        step2_4_5_flows: payload.step2_4_5_flows,
      })
      const snapshotCheck = validateFullSnapshot(candidate)
      if (!snapshotCheck.ok) {
        return { ok: false, mode, error: snapshotCheck.error, presentKeys: keys, missingKeys: [] }
      }

      const nextIdentity = resolveIdentity(candidate)
      const sameIdentity = nextIdentity.taskId === state.identity.taskId && nextIdentity.revision === state.identity.revision
      const changedKeys = ALL_BUNDLE_KEYS.filter(key => !sectionEqual(candidate[key], currentBundle[key]))
      const invalidatedSteps = sameIdentity
        ? [...new Set(changedKeys.flatMap(key => STEP_IDS_BY_SECTION[key] || []))]
        : CHECKLIST_ITEMS.map(i => i.id)
      const resetsReview = !sameIdentity || changedKeys.some(key => CHART_SECTIONS.includes(key))

      return {
        ok: true,
        mode,
        keys,
        keptKeys,
        changedKeys,
        sameIdentity,
        isNewSession: !sameIdentity,
        resetsReview,
        invalidatedSteps,
        currentIdentity: { ...state.identity },
        nextIdentity,
        candidate,
      }
    }

    // mode === 'update'
    if (keys.includes('task')) {
      const incomingTaskId = typeof payload.task.taskId === 'string' ? payload.task.taskId.trim() : ''
      const incomingRev = typeof payload.task.revision === 'string' ? payload.task.revision.trim() : ''
      if (incomingTaskId && incomingTaskId !== state.identity.taskId) {
        return {
          ok: false,
          mode,
          error: `task.taskId: "${incomingTaskId}" does not match current task "${state.identity.taskId}". Use "Open task" to switch tasks.`,
          presentKeys: keys,
          missingKeys: [],
        }
      }
      if (incomingRev && incomingRev !== state.identity.revision) {
        return {
          ok: false,
          mode,
          error: `task.revision: "${incomingRev}" does not match current revision "${state.identity.revision}". Use "Open task" to open a new revision.`,
          presentKeys: keys,
          missingKeys: [],
        }
      }
    }

    const candidate = cloneJson({
      task: keys.includes('task') ? { ...currentBundle.task, ...payload.task } : currentBundle.task,
      step1_business: keys.includes('step1_business') ? payload.step1_business : currentBundle.step1_business,
      step1_scope: keys.includes('step1_scope') ? payload.step1_scope : currentBundle.step1_scope,
      step2_4_5_flows: keys.includes('step2_4_5_flows') ? payload.step2_4_5_flows : currentBundle.step2_4_5_flows,
    })

    const snapshotCheck = validateFullSnapshot(candidate)
    if (!snapshotCheck.ok) {
      return { ok: false, mode, error: snapshotCheck.error, presentKeys: keys, missingKeys: [] }
    }

    const changedKeys = ALL_BUNDLE_KEYS.filter(key => !sectionEqual(candidate[key], currentBundle[key]))
    const invalidatedSteps = [...new Set(changedKeys.flatMap(key => STEP_IDS_BY_SECTION[key] || []))]
    const resetsReview = changedKeys.some(key => CHART_SECTIONS.includes(key))

    return {
      ok: true,
      mode,
      keys,
      keptKeys,
      changedKeys,
      sameIdentity: true,
      isNewSession: false,
      resetsReview,
      invalidatedSteps,
      currentIdentity: { ...state.identity },
      nextIdentity: { ...state.identity },
      candidate,
    }
  }

  /**
   * Validates and applies a bundle atomically. Nothing mutates if validation fails.
   * @returns {{ ok: true, mode: string, keys: string[], changedKeys: string[], isNewSession: boolean, storageOk: boolean } | { ok: false, error: string }}
   */
  function importBundle (payload, { mode = 'open' } = {}) {
    const preview = previewImport(payload, mode)
    if (!preview.ok) return preview

    const { candidate, nextIdentity, changedKeys, isNewSession, invalidatedSteps, resetsReview, keys, keptKeys } = preview

    state.identity = nextIdentity
    state.task = candidate.task
    state.business = candidate.step1_business
    state.scope = candidate.step1_scope
    state.flows = candidate.step2_4_5_flows.flows
    state.functions = candidate.step2_4_5_flows.functions

    if (isNewSession) {
      state.activeFlowId = state.flows[0].id
      state.fnStack = []
      state.checkedSteps = {}
      state.outcome = 'pending'
      state.findings = ''
      state.evidenceUrl = ''
      state.sessionNonce += 1
    } else {
      if (!state.flows.some(f => f.id === state.activeFlowId)) {
        state.activeFlowId = state.flows[0].id
      }
      if (changedKeys.includes('step2_4_5_flows')) {
        state.fnStack = []
      }
      if (changedKeys.includes('step1_scope')) {
        state.sessionNonce += 1
      }
      for (const stepId of invalidatedSteps) {
        delete state.checkedSteps[stepId]
      }
      if (resetsReview) {
        state.outcome = 'pending'
      }
    }

    const writeRes = persist()
    return {
      ok: true,
      mode,
      keys,
      keptKeys,
      changedKeys,
      isNewSession,
      resetsReview,
      storageOk: writeRes.ok,
      storageWarning: writeRes.ok ? '' : writeRes.error,
    }
  }

  /** Resets back to the default Warehouse Shipment sample as a fresh review session (`0/5`, `Pending`). */
  function resetToDefault () {
    const defaults = createDefaultBundle()
    const fresh = createFreshReview()

    state.identity = resolveIdentity(defaults)
    state.task = defaults.task
    state.business = defaults.step1_business
    state.scope = defaults.step1_scope
    state.flows = defaults.step2_4_5_flows.flows
    state.functions = defaults.step2_4_5_flows.functions
    state.activeFlowId = state.flows[0].id
    state.fnStack = []
    state.checkedSteps = fresh.checkedSteps
    state.outcome = fresh.outcome
    state.findings = fresh.findings
    state.evidenceUrl = fresh.evidenceUrl
    state.sessionNonce += 1

    return persist()
  }

  return {
    state,
    activeFlow,
    selectedFnId,
    selectedFn,
    progress,
    outcomeMeta,
    toggleChecked,
    setOutcome,
    setFindings,
    setEvidenceUrl,
    setActiveFlow,
    openFunction,
    goBack,
    closeInspector,
    getCurrentBundle,
    getDefaultBundle: createDefaultBundle,
    previewImport,
    importBundle,
    resetToDefault,
  }
}
