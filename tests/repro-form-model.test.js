/**
 * V1 ROOT-CAUSE REPRO: drives the factory card's EXACT wiring with the REAL
 * official SettingsFormModel (compiled from the published TypeScript source)
 * and a REAL-semantic fake scope, through a minimal stateful hooks runtime.
 * Scenarios: initial disabled save → edit→dirty → save→landed/overridden →
 * reset→unset→official default restored → invalid draft blocks save.
 *
 * The npm bundle itself cannot load under node (ambient-dependency barrel),
 * so the factory's `require('@deepseek-ai/dsh-client-ui-primitives')` is fed
 * the REAL compiled model/field helpers plus stub presentational components;
 * every behavior under test (staging/shell/save/reset) is the official code.
 *
 * Run with the stub loader: node --loader ./tests/stub-css-loader.mjs --test tests/
 *
 * @module dsh-mm-resilience/tests/repro-form-model.test
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const realFormModel = await import(pathToFileURL(path.join(root, '.compiled/form-model.js')).href)

/* ------------------------------------------------------------------ *
 * Minimal stateful hooks runtime: enough React for the Card to stage,
 * re-render on notify, and expose the official shell/field/action props.
 * ------------------------------------------------------------------ */
function createMiniReact() {
  /** @type {any[]} */
  const slots = []
  /** @type {{ cursor: number, element: any, tree: any, subscribed: boolean }} */
  const state = { cursor: 0, element: null, tree: null, subscribed: false }
  /** Reset hook state so each test mounts a fresh Card instance. */
  function reset() {
    slots.length = 0
    state.cursor = 0
    state.element = null
    state.tree = null
    state.subscribed = false
  }

  const react = {
    // Capture only — mount/rerender drive function components so hooks run.
    /**
     * @param {any} type
     * @param {any} props
     * @param {...any} children
     */
    createElement(type, props, ...children) {
      return { type, props: { ...props, ...(children.length === 0 ? {} : { children: children.length === 1 ? children[0] : children }) } }
    },
    useEffect() { /* dispose bookkeeping not needed for the repro */ },
    /**
     * @param {any} initial
     */
    useState(initial) {
      const index = state.cursor
      state.cursor += 1
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial
      return [slots[index], /** @param {any} value */ (value) => {
        slots[index] = typeof value === 'function' ? value(slots[index]) : value
      }]
    },
    /**
     * @param {(onStoreChange: () => void) => void} subscribe
     * @param {() => any} getSnapshot
     */
    useSyncExternalStore(subscribe, getSnapshot) {
      if (!state.subscribed) {
        state.subscribed = true
        subscribe(() => { if (state.element) rerender() })
      }
      return getSnapshot()
    },
  }

  function rerender() {
    if (state.element === null) return null
    state.cursor = 0
    state.tree = state.element.type(state.element.props)
    return state.tree
  }

  /**
   * @param {any} element
   */
  function mount(element) {
    state.element = element
    return rerender()
  }

  Object.assign(react, { mount, rerender, mounted: () => state.tree, reset })
  return react
}

/* ------------------------------------------------------------------ *
 * Fake scope with REAL SettingsFormScopeSnapshot semantics.
 * ------------------------------------------------------------------ */
/**
 * @param {Record<string, any>} initialValue
 */
function createFakeScope(initialValue) {
  const listeners = new Set()
  /** @type {{ status: string, value: Record<string, any>, base: Record<string, any>, user: Record<string, any>, writable: boolean, revision: number }} */
  const state = {
    status: 'ready',
    value: { ...initialValue },
    base: {},
    user: {},
    writable: true,
    revision: 1,
  }
  /** @type {{ ops: Array<{ op: string, path: string[], value?: any }>, expectedRevision?: number }[]} */
  const mutateCalls = []
  const scope = {
    mutateCalls,
    listeners,
    getSnapshot: () => state,
    /**
     * @param {() => void} listener
     */
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /**
     * @param {Array<{ op: string, path: string[], value?: any }>} ops
     * @param {number} [expectedRevision]
     */
    mutate: async (ops, expectedRevision) => {
      mutateCalls.push({ ops: structuredClone(ops), expectedRevision })
      if (expectedRevision !== undefined && expectedRevision !== state.revision) return false
      state.revision += 1
      for (const op of ops) {
        if (op.op === 'set') state.user[op.path[0]] = op.value
        else delete state.user[op.path[0]]
      }
      // The Host re-projects value = defaults over user layer.
      state.value = { ...initialValue, ...state.user }
      for (const listener of listeners) listener()
      return true
    },
  }
  return scope
}

/* Load the factory once, feeding the REAL compiled model + stub components. */
/** @type {any} */
let loaded
async function loadFactory() {
  if (loaded !== undefined) return loaded
  /** @type {any} */
  let captured
  globalThis.window = { __ModuleLoader__: { load: (registration) => { captured = registration } } }
  globalThis.document = {
    createElement: () => ({ dataset: {}, style: {}, textContent: '', append () {}, remove () {} }),
    head: { append () {} },
  }
  const miniReact = createMiniReact()
  /** @param {string} name */
  const stub = (name) => () => ({ type: name })
  const primitives = {
    SettingsFormModel: realFormModel.SettingsFormModel,
    settingsNumberField: realFormModel.settingsNumberField,
    SettingsForm: stub('SettingsForm'),
    SettingsValueField: stub('SettingsValueField'),
    Tooltip: stub('Tooltip'),
    IconInfoOutlineRegular: stub('IconInfoOutlineRegular'),
  }
  /** @param {string} specifier */
  const require = (specifier) => {
    if (specifier === 'react') return miniReact
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') return primitives
    throw new Error(`unexpected require: ${specifier}`)
  }
  loaded = (async () => {
    await import(pathToFileURL(path.join(root, 'client/index.js')).href)
    return { registration: captured, moduleExports: captured.factory(require), miniReact }
  })()
  return loaded
}

/**
 * @param {any} node
 * @param {(node: any) => void} visit
 */
function walk(node, visit) {
  if (node === null || node === undefined || typeof node !== 'object') return
  visit(node)
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit)
    return
  }
  if (Array.isArray(node.children)) for (const child of node.children) walk(child, visit)
  if (node.props && Array.isArray(node.props.children)) walk(node.props.children, visit)
  if (node.props && node.props.children && !Array.isArray(node.props.children)) walk(node.props.children, visit)
}

/**
 * @param {any} [preparedScope]
 */
async function mountCard(preparedScope) {
  const { moduleExports, miniReact } = await loadFactory()
  miniReact.reset()
  const scope = preparedScope ?? createFakeScope({ maxImagePixels: 4_194_304, maxDescribedPerMessage: 20, describeConcurrency: 4 })
  /** @type {any[]} */
  const registrations = []
  const ctx = {
    locale: { bind: () => /** @param {string} key */ (key) => key, register: () => {} },
    remote: { $on: () => () => {}, pluginManager: { listBundles: async () => [{ name: 'dsh-mm-resilience', enabled: true }] } },
    configForms: { get: /** @param {string} ns */ (ns) => (ns === 'mm-resilience' ? scope : undefined) },
    slots: {
      inject: /** @param {string} name @param {() => void} register */ (name, register) => register(),
      register: /** @param {any} options @param {(props: any) => any} render */ (options, render) => registrations.push({ options, render }),
    },
    effect: /** @param {() => any} fn */ (fn) => {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
  }
  moduleExports.apply(ctx)
  miniReact.mount(registrations[0].render({ view: 'page' }))
  // Function components are captured, not invoked: identify them structurally
  // (the official SettingsForm carries state+labels; our fields carry mmrr- ids).
  const query = () => {
    /** @type {any[]} */
    const forms = []
    /** @type {any[]} */
    const fields = []
    /** @type {any[]} */
    const resets = []
    walk(miniReact.mounted(), (node) => {
      if (typeof node.type === 'function' && node.props.state !== undefined && node.props.labels !== undefined) forms.push(node)
      if (typeof node.type === 'function' && typeof node.props.id === 'string' && node.props.id.startsWith('mmrr-') && typeof node.props.onEdit === 'function') fields.push(node)
      if (node.type === 'button' && node.props?.className === 'mmrr-reset') resets.push(node)
    })
    return { form: forms[0], fields, resets }
  }
  return { scope, miniReact, query }
}

test('V1.A initial: save disabled (not dirty), fields show official defaults', async () => {
  const { query } = await mountCard()
  const { form, fields } = query()
  assert.equal(fields.length, 3)
  assert.deepEqual(fields.map((f) => f.props.text), ['4194304', '20', '4'])
  assert.equal(form.props.state.dirty, false)
  assert.equal(form.props.state.available, true)
})

test('V1.B edit → dirty → save lands ops → drafts clear → overridden true', async () => {
  const { scope, miniReact, query } = await mountCard()
  let { fields, resets } = query()
  const pixels = fields.find((f) => f.props.id === 'mmrr-pixels')
  pixels.props.onEdit('262144')
  miniReact.rerender()
  ;({ fields, resets } = query())
  assert.equal(fields.find((f) => f.props.id === 'mmrr-pixels').props.text, '262144')
  let { form } = query()
  assert.equal(form.props.state.dirty, true, 'save enables after an edit')

  await form.props.onSave()
  miniReact.rerender()
  assert.equal(scope.mutateCalls.length, 1, 'one revision-fenced mutate')
  assert.deepEqual(scope.mutateCalls[0].ops, [{ op: 'set', path: ['maxImagePixels'], value: 262144 }])
  assert.equal(scope.mutateCalls[0].expectedRevision, 1)
  assert.equal(scope.getSnapshot().value.maxImagePixels, 262144, 'landed in the section')
  ;({ form, fields, resets } = query())
  assert.equal(form.props.state.dirty, false, 'drafts cleared after landing')
  assert.equal(fields.find((f) => f.props.id === 'mmrr-pixels').props.overridden, false, '已覆盖 badge never renders (user-directed removal)')
  assert.equal(resets.length, 1, 'our 恢复默认 appears for the value-differs field')
})

test('V1.C reset → clear op → user layer emptied → official default restored', async () => {
  const { scope, miniReact, query } = await mountCard()
  let { fields, resets } = query()
  fields.find((f) => f.props.id === 'mmrr-pixels').props.onEdit('262144')
  let { form } = query()
  await form.props.onSave()
  miniReact.rerender()

  ;({ resets } = query())
  assert.equal(resets.length, 1, 'reset control present while the override differs')
  resets[0].props.onClick()
  miniReact.rerender()
  ;({ form } = query())
  assert.equal(form.props.state.dirty, true, 'a staged clear marks the form dirty')
  await form.props.onSave()
  miniReact.rerender()
  const resetCall = scope.mutateCalls.at(-1)
  assert.deepEqual(resetCall.ops, [{ op: 'unset', path: ['maxImagePixels'] }], 'reset writes the official unset op')
  assert.equal(scope.getSnapshot().value.maxImagePixels, 4_194_304, 'official default re-inherited')
  ;({ resets } = query())
  assert.equal(resets.length, 0, 'value back at default — reset control disappears')
})

test('V1.D invalid draft blocks save (out-of-bounds via our boundedField)', async () => {
  const { scope, miniReact, query } = await mountCard()
  let { fields } = query()
  fields.find((f) => f.props.id === 'mmrr-pixels').props.onEdit('99999999')
  miniReact.rerender()
  const snapshot = query()
  const form = snapshot.form
  fields = snapshot.fields
  const pixels = fields.find((f) => f.props.id === 'mmrr-pixels')
  assert.equal(pixels.props.invalid, true, 'boundedField flags out-of-range inline')
  assert.equal(form.props.state.invalid, true, 'shell blocks the save')
  await form.props.onSave()
  assert.equal(scope.mutateCalls.length, 0, 'no write escaped')
})

test('V1.E revision conflict keeps drafts (failed state) — official resilience', async () => {
  const scope = createFakeScope({ maxImagePixels: 4_194_304, maxDescribedPerMessage: 20, describeConcurrency: 4 })
  // Simulate a concurrent writer between read and save.
  const originalMutate = scope.mutate.bind(scope)
  scope.mutate = async (ops, rev) => {
    if (scope.mutateCalls.length === 0) {
      scope.getSnapshot().revision = 99
    }
    return originalMutate(ops, rev)
  }
  const { miniReact, query } = await mountCard(scope)
  let { fields } = query()
  fields.find((f) => f.props.id === 'mmrr-pixels').props.onEdit('262144')
  let { form } = query()
  await form.props.onSave()
  miniReact.rerender()
  ;({ form } = query())
  assert.equal(form.props.state.failed, true, 'conflict surfaces the official saveFailed state')
  assert.equal(form.props.state.dirty, true, 'drafts retained for correction')
})

test('V1.F StrictMode/remount safety: hoisted controller survives remount; edits still notify; save lands', async () => {
  const { moduleExports, miniReact } = await loadFactory()
  miniReact.reset()
  const scope = createFakeScope({ maxImagePixels: 4_194_304, maxDescribedPerMessage: 20, describeConcurrency: 4 })
  /** @type {any[]} */
  const registrations = []
  const ctx = {
    locale: { bind: () => /** @param {string} key */ (key) => key, register: () => {} },
    remote: { $on: () => () => {}, pluginManager: { listBundles: async () => [{ name: 'dsh-mm-resilience', enabled: true }] } },
    configForms: { get: /** @param {string} ns */ (ns) => (ns === 'mm-resilience' ? scope : undefined) },
    slots: {
      inject: /** @param {string} name @param {() => void} register */ (name, register) => register(),
      register: /** @param {any} options @param {(props: any) => any} render */ (options, render) => registrations.push({ options, render }),
    },
    effect: /** @param {() => any} fn */ (fn) => {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
  }
  moduleExports.apply(ctx)
  // First mount.
  miniReact.mount(registrations[0].render({ view: 'page' }))
  // Simulated unmount + remount (React StrictMode replay / page navigation):
  // the controller is a prop — plugin lifetime, never disposed by the card.
  miniReact.reset()
  miniReact.mount(registrations[0].render({ view: 'page' }))

  const fieldsOf = () => {
    /** @type {any[]} */
    const fields = []
    walk(miniReact.mounted(), (node) => {
      if (typeof node.type === 'function' && String(node.props.id ?? '').startsWith('mmrr-') && typeof node.props.onEdit === 'function') fields.push(node)
    })
    return fields
  }
  const formOf = () => {
    /** @type {any} */
    let form
    walk(miniReact.mounted(), (node) => {
      if (typeof node.type === 'function' && node.props.state !== undefined && node.props.labels !== undefined) form = node
    })
    return form
  }

  fieldsOf().find((f) => f.props.id === 'mmrr-pixels').props.onEdit('262144')
  miniReact.rerender()
  assert.equal(formOf().props.state.dirty, true, 'edits still re-render after remount')
  await formOf().props.onSave()
  miniReact.rerender()
  assert.equal(scope.mutateCalls.length, 1, 'save lands through the surviving controller')
  assert.equal(formOf().props.state.dirty, false)
})

test('V1.G reset-control rule: shows iff value differs from default; saved override equal to default shows none', async () => {
  const { query, miniReact } = await mountCard()
  // Default state: no reset controls, and the official badge is always off.
  assert.equal(query().resets.length, 0)
  // Edit pixels 4194304→1048576 (differs): control appears while staged.
  query().fields.find((f) => f.props.id === 'mmrr-pixels').props.onEdit('1048576')
  miniReact.rerender()
  assert.equal(query().resets.length, 1)
  // Edit back to the default: control hides IMMEDIATELY; save sees a draft
  // equal to the committed value → not dirty.
  query().fields.find((f) => f.props.id === 'mmrr-pixels').props.onEdit('4194304')
  miniReact.rerender()
  assert.equal(query().resets.length, 0)
  assert.equal(query().form.props.state.dirty, false)
  // A SAVED override equal to the default shows none either (value rule).
  const { scope } = await mountCard()
  scope.getSnapshot().user.maxDescribedPerMessage = 20 // presence, equal to default
  scope.getSnapshot().value.maxDescribedPerMessage = 20
  for (const listener of scope.listeners) listener()
  assert.equal(query().resets.length, 0, 'presence-equal-to-default shows none')
})

test('V1.H save of a non-pixel field lands and shows the 已保存 status line', async () => {
  const { query, miniReact, scope } = await mountCard()
  query().fields.find((f) => f.props.id === 'mmrr-count').props.onEdit('10')
  miniReact.rerender()
  await query().form.props.onSave()
  miniReact.rerender()
  assert.equal(scope.mutateCalls.length, 1)
  assert.deepEqual(scope.mutateCalls[0].ops, [{ op: 'set', path: ['maxDescribedPerMessage'], value: 10 }])
  /** @type {any} */
  let note = null
  walk(miniReact.mounted(), (node) => { if (node.props?.role === 'status') note = node })
  assert.equal(note?.props?.children, 'savedNote', '已保存 status after a substantive save')
})
