/**
 * State for the AL Task Review Studio page.
 *
 * Module-level singleton (same pattern as useToast): every component that calls
 * useAlReviewStore() shares one reactive state. Each bundle section is persisted
 * to localStorage on its own key, so a partial import only touches what it sends.
 */
import { computed, reactive } from 'vue'
import { createDefaultBundle } from '@/data/alReview/defaultBundle'
import { CHECKLIST_ITEMS, STORAGE_KEYS } from '@/utils/alReview/constants'
import {
  validateBundle,
  validateBusiness,
  validateFlows,
  validateSchema,
} from '@/utils/alReview/validators'

function readStorage (key, validate, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!validate || validate(parsed).ok) return parsed
    }
  } catch {
    // Corrupt or unavailable storage: fall back to defaults.
  }
  return fallback
}

function writeStorage (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or disabled: keep working in memory.
  }
}

function loadInitialState () {
  const defaults = createDefaultBundle()
  const savedTask = readStorage(STORAGE_KEYS.task, null, null)
  const flows = readStorage(STORAGE_KEYS.flows, validateFlows, defaults.step2_4_5_flows)

  return {
    task: savedTask?.title ? savedTask : defaults.task,
    business: readStorage(STORAGE_KEYS.business, validateBusiness, defaults.step1_business),
    schema: readStorage(STORAGE_KEYS.schema, validateSchema, defaults.step1b_schema),
    flows: flows.flows,
    functions: flows.functions,
    activeFlowId: flows.flows[0].id,
    /** Call path opened in the inspector; last entry is the selected function. */
    fnStack: [],
    checkedSteps: readStorage(STORAGE_KEYS.checked, null, {}),
  }
}

let state = null

export function useAlReviewStore () {
  if (!state) state = reactive(loadInitialState())

  // ---- Derived -----------------------------------------------------------
  const activeFlow = computed(() => state.flows.find(f => f.id === state.activeFlowId) || state.flows[0])
  const selectedFnId = computed(() => state.fnStack.at(-1) ?? null)
  const selectedFn = computed(() => (selectedFnId.value ? state.functions[selectedFnId.value] : null))
  const progress = computed(() => {
    const done = CHECKLIST_ITEMS.filter(item => state.checkedSteps[item.id]).length
    return { done, total: CHECKLIST_ITEMS.length, percent: Math.round((done / CHECKLIST_ITEMS.length) * 100) }
  })

  // ---- Checklist / flows -------------------------------------------------
  function toggleChecked (id) {
    state.checkedSteps[id] = !state.checkedSteps[id]
    writeStorage(STORAGE_KEYS.checked, state.checkedSteps)
  }

  function setActiveFlow (flowId) {
    state.activeFlowId = flowId
  }

  // ---- Inspector navigation ---------------------------------------------
  /**
   * Opens a function in the inspector.
   * `reset: true` starts a new call path (click from the sequence diagram);
   * otherwise drills down, or rewinds when the function is already on the path.
   */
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

  // ---- Import / export ---------------------------------------------------
  function getCurrentBundle () {
    return {
      task: state.task,
      step1_business: state.business,
      step1b_schema: state.schema,
      step2_4_5_flows: { flows: state.flows, functions: state.functions },
    }
  }

  /**
   * Validates and applies a full or partial bundle. Nothing changes if any key is invalid.
   * @returns {{ ok: true, keys: string[] } | { ok: false, error: string }}
   */
  function importBundle (bundle) {
    const result = validateBundle(bundle)
    if (!result.ok) return result

    if (result.keys.includes('task')) {
      state.task = { ...state.task, ...bundle.task }
      writeStorage(STORAGE_KEYS.task, state.task)
    }
    if (result.keys.includes('step1_business')) {
      state.business = bundle.step1_business
      writeStorage(STORAGE_KEYS.business, state.business)
    }
    if (result.keys.includes('step1b_schema')) {
      state.schema = bundle.step1b_schema
      writeStorage(STORAGE_KEYS.schema, state.schema)
    }
    if (result.keys.includes('step2_4_5_flows')) {
      const { flows, functions } = bundle.step2_4_5_flows
      state.flows = flows
      state.functions = functions
      state.activeFlowId = flows[0].id
      state.fnStack = []
      writeStorage(STORAGE_KEYS.flows, { flows, functions })
    }
    return result
  }

  return {
    state,
    activeFlow,
    selectedFnId,
    selectedFn,
    progress,
    toggleChecked,
    setActiveFlow,
    openFunction,
    goBack,
    closeInspector,
    getCurrentBundle,
    getDefaultBundle: createDefaultBundle,
    importBundle,
  }
}
