/**
 * Client-half smoke test: executes the prebuilt factory exactly the way the
 * browser would (window.__ModuleLoader__.load capture → factory(require) →
 * apply(fakeCtx) → render('page'/'summary')) with fake react and a faithful
 * fake of the ui-primitives surface the card consumes, asserting the wiring
 * that makes the official-flat card visible: factory shape, unconditional
 * plugins.bundle.config registration (key = package name), official
 * component usage (SettingsForm/SettingsValueField/Tooltip present in the
 * tree), no hand-drawn control chrome, and the b1 fan-out ops (set + unset
 * restore-official path).
 *
 * @module dsh-mm-resilience/tests/client.test
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')

/**
 * Depth-first element visitor over captured createElement trees.
 * @param {any} node - captured fake-react element (open fixture JSON).
 * @param {(node: any) => void} visit
 */
function walk(node, visit) {
  if (node === null || node === undefined || typeof node !== 'object') return
  visit(node)
  const children = node.props?.children ?? node.children
  if (Array.isArray(children)) {
    for (const child of children) walk(child, visit)
  } else if (children && typeof children === 'object') {
    walk(children, visit)
  }
}

/**
 * Fake react over open fixture trees (`any` elements).
 * @returns {{ createElement: (type: any, props: any, ...children: any[]) => any, useEffect: () => void, useState: (initial: any) => [any, (value: any) => void], useSyncExternalStore: (subscribe: any, getSnapshot: () => any) => any }}
 */
function fakeReact() {
  return {
    // Function components are invoked eagerly (with children folded into
    // props, React-style) so nested official components record their calls.
    createElement: (type, props, ...children) => {
      const merged = children.length === 0
        ? { ...props }
        : { ...props, children: children.length === 1 ? children[0] : children }
      if (typeof type === 'function') return type(merged)
      return { type, props: merged, children: children.length === 1 ? [children[0]] : children }
    },
    useEffect: () => {},
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useSyncExternalStore: (subscribe, getSnapshot) => getSnapshot(),
  }
}

/** Faithful-enough fake of the ui-primitives surface the card consumes (fixture JSON stays `any`). */
/**
 * @returns {{ calls: { fields: any[], forms: any[], tooltips: any[] }, SettingsForm: (props: any) => any, SettingsValueField: (props: any) => any, SettingsFormModel: any, settingsNumberField: (field: string) => any, Tooltip: (props: any) => any, IconInfoOutlineRegular: (props: any) => any }}
 */
function fakePrimitives() {
  /** @type {{ fields: any[], forms: any[], tooltips: any[] }} */
  const calls = { fields: [], forms: [], tooltips: [] }
  /** @param {any} props */
  const SettingsForm = (props) => {
    calls.forms.push(props)
    return { type: 'SettingsForm', props, children: props.children }
  }
  /** @param {any} props */
  const SettingsValueField = (props) => {
    calls.fields.push(props)
    return { type: 'SettingsValueField', props }
  }
  class SettingsFormModel {
    /**
     * @param {any} scope
     * @param {any} specs
     */
    constructor(scope, specs) {
      this.scope = scope
      this.specs = specs
    }
    /**
     * @param {() => any} project
     */
    bind(project) {
      return { getSnapshot: project, subscribe: () => () => {} }
    }
    shell() {
      const snapshot = this.scope.getSnapshot()
      return { available: snapshot.status === 'ready', writable: snapshot.writable !== false, dirty: false, invalid: false, saving: false, failed: false }
    }
    /**
     * @param {string} field
     */
    field(field) {
      const snapshot = this.scope.getSnapshot()
      return { text: String(snapshot.value?.[field] ?? ''), overridden: false, invalid: false }
    }
    actions() {
      return { edit: () => {}, resetField: () => {}, save: async () => {}, discard: () => {} }
    }
    async save() {}
    dispose() {}
  }
  /**
   * @param {string} field
   */
  const settingsNumberField = (field) => ({
    field,
    /**
     * @param {any} v
     */
    format: (v) => String(v),
    /**
     * @param {any} t
     */
    parse: (t) => ({ kind: 'set', value: Number(t) }),
  })
  /** @param {any} props */
  const Tooltip = (props) => {
    calls.tooltips.push(props)
    return { type: 'Tooltip', props, children: props.children }
  }
  /** @param {any} props */
  const IconInfoOutlineRegular = (props) => ({ type: 'IconInfoOutlineRegular', props })
  return { calls, SettingsForm, SettingsValueField, SettingsFormModel, settingsNumberField, Tooltip, IconInfoOutlineRegular }
}

/** @type {Promise<{ registration: any, moduleExports: any, primitives: ReturnType<typeof fakePrimitives> }> | undefined} */
let loadedClient
function loadClient() {
  if (loadedClient !== undefined) return loadedClient
  /** @type {{ id: string, factory: (require: (specifier: string) => any) => any } | undefined} */
  let captured
  globalThis.window = { __ModuleLoader__: { load: (registration) => { captured = registration } } }
  globalThis.document = {
    createElement: () => ({ dataset: {}, style: {}, textContent: '', append () {}, remove () {} }),
    head: { append () {} },
  }
  const react = fakeReact()
  const primitives = fakePrimitives()
  /**
   * @param {string} specifier
   */
  const require = (specifier) => {
    if (specifier === 'react') return react
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') return primitives
    throw new Error(`unexpected require: ${specifier}`)
  }
  loadedClient = (async () => {
    await import(pathToFileURL(path.join(root, 'client/index.js')).href)
    assert.ok(captured, 'client registration captured')
    return { registration: captured, moduleExports: captured.factory(require), primitives }
  })()
  return loadedClient
}

/**
 * @param {string} ns
 */
function formFor(ns) {
  /** @type {Set<() => void>} */
  const listeners = new Set()
  /** @type {any} */
  const value = ns === 'mm-resilience'
    ? { maxImagePixels: 4_194_304, maxDescribedPerMessage: 20, describeConcurrency: 4 }
    : { providers: { sz: {}, openai: {} } }
  let revision = 7
  /** @type {any[]} */
  const mutateCalls = []
  return {
    mutateCalls,
    getSnapshot: () => ({ status: 'ready', value, revision, writable: true }),
    /**
     * @param {() => void} listener
     */
    subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
    /**
     * @param {any[]} ops
     * @param {unknown} expectedRevision
     */
    mutate: async (ops, expectedRevision) => {
      mutateCalls.push({ ops, expectedRevision })
      if (expectedRevision !== revision) return false
      revision += 1
      for (const op of ops) {
        if (op.op === 'unset') {
          let node = value
          for (let i = 0; i < op.path.length - 1; i += 1) node = node[op.path[i]]
          delete node[op.path[op.path.length - 1]]
        } else {
          let node = value
          for (let i = 0; i < op.path.length - 1; i += 1) node = node[op.path[i]]
          node[op.path[op.path.length - 1]] = op.value
        }
      }
      for (const listener of listeners) listener()
      return true
    },
  }
}

/**
 * @param {{ forms?: { [ns: string]: any }, listBundles?: (...args: any[]) => Promise<any[]> }} [options]
 */
function fakeCtx({ forms = {}, listBundles } = {}) {
  /** @type {any[]} */
  const registrations = []
  /** @type {any[]} */
  const listeners = []
  const ctx = {
    locale: { bind: () => (/** @param {string} key */ (key) => key), register: () => {} },
    configForms: { get: /** @param {string} ns */ (ns) => forms[ns] ?? formFor(ns) },
    remote: {
      /**
       * @param {string} event
       * @param {() => void} listener
       */
      $on: (event, listener) => {
        listeners.push({ event, listener })
        return () => {}
      },
      pluginManager: { listBundles: listBundles ?? (async () => fakeCtx.bundles ?? []) },
    },
    slots: {
      /**
       * @param {string} name
       * @param {() => any} register
       */
      inject: (name, register) => register(),
      /**
       * @param {any} options
       * @param {(slotProps?: { view?: string }) => any} render
       */
      register: (options, render) => { registrations.push({ options, render }) },
    },
    /**
     * @param {() => any} fn
     */
    effect: (fn) => {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
  }
  return { ctx, registrations, listeners }
}
fakeCtx.bundles = [{ name: 'dsh-mm-resilience', enabled: true }]

test('factory: package-name id, apply/inject exports', async () => {
  const { registration, moduleExports } = await loadClient()
  assert.equal(registration.id, 'dsh-mm-resilience')
  assert.equal(typeof moduleExports.apply, 'function')
  assert.deepEqual(moduleExports.inject, ['slots', 'locale', 'remote', 'configForms'])
})

test('apply: unconditional plugins.bundle.config registration keyed by package name', async () => {
  const { moduleExports } = await loadClient()
  const { ctx, registrations } = fakeCtx()
  moduleExports.apply(ctx)
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].options.name, 'plugins.bundle.config')
  assert.equal(registrations[0].options.key, 'dsh-mm-resilience')
})

test('page view renders the official SettingsForm + SettingsValueField tree with Tooltip ⓘ', async () => {
  const { moduleExports, primitives } = await loadClient()
  const { ctx, registrations } = fakeCtx()
  moduleExports.apply(ctx)
  // The fake createElement invokes Card eagerly (hooks are synchronous), so
  // the page render returns the fully rendered div tree.
  const tree = registrations[0].render({ view: 'page' })
  assert.equal(tree.type, 'div')
  const form = tree.children[0]
  assert.equal(form.type, 'SettingsForm')
  assert.equal(typeof form.props.onSave, 'function')
  assert.equal(typeof form.props.onDiscard, 'function')
  assert.deepEqual(Object.keys(form.props.labels).sort(), ['readOnly', 'save', 'saveFailed', 'saving', 'unavailable'])
  // one merged region (no section headings): a single grid of 3 cells, each
  // field label carrying its own hover ⓘ Tooltip inline.
  const grid = Array.isArray(form.children) ? form.children[0] : form.children
  assert.equal(grid.props.className, 'mmrr-limits', 'single merged grid child')
  assert.equal(primitives.calls.tooltips.length, 3, 'one hover ⓘ per field label')
  assert.equal(primitives.calls.fields.length, 3, 'pixels + count + concurrency official fields')
  const ids = primitives.calls.fields.map((f) => f.id).sort()
  assert.deepEqual(ids, ['mmrr-concurrency', 'mmrr-count', 'mmrr-pixels'])
  for (const field of primitives.calls.fields) {
    assert.equal(field.numeric, true)
    assert.equal(field.help, undefined, 'V4: no field-level ⓘ/expandable help')
    assert.equal(typeof field.hint, 'string', 'single-line hint remains')
    assert.equal(typeof field.onEdit, 'function')
    assert.equal(typeof field.onReset, 'function')
  }
  // each field wrapped in a .mmrr-cell (breaks the official .field + .field
  // sibling separator that produced the orphan half-width line)
  /** @type {any[]} */
  const cells = []
  walk(tree, (node) => { if (typeof node.props?.className === 'string' && node.props.className.includes('mmrr-cell')) cells.push(node) })
  assert.equal(cells.length, 3)
  assert.equal(cells[2].props.className.includes('mmrr-cell--wide'), true, 'concurrency spans its own full row (locked 2-column layout)')
  // bottom: inline status note only (official hint styling) — the separate
  // re-apply control is gone; change+save re-applies to all routes.
  assert.equal(tree.children[1], null, 'no note rendered before any save')
})

test('summary view renders a plain one-liner span', async () => {
  const { moduleExports } = await loadClient()
  const { ctx, registrations } = fakeCtx()
  moduleExports.apply(ctx)
  const summary = registrations[0].render({ view: 'summary' })
  assert.equal(summary.type, 'span')
})

test('disable handover: plugin-manager/changed with our bundle disabled unsets rows equal to the committed value', async () => {
  const { moduleExports } = await loadClient()
  // Simple recording fake: always accepts, records ops/revision.
  /** @type {any[]} */
  const mutateCalls = []
  const llmForm = {
    getSnapshot: () => ({
      status: 'ready', revision: 4, writable: true,
      value: { providers: { sz: { requestImagePixelBudget: 1_048_576 }, zai: { requestImagePixelBudget: 262_144 } } },
      user: { providers: { sz: { requestImagePixelBudget: 1_048_576 }, zai: { requestImagePixelBudget: 262_144 } } },
      base: { providers: { sz: { requestImagePixelBudget: 4_194_304 }, zai: { requestImagePixelBudget: 4_194_304 } } },
    }),
    subscribe: () => () => {},
    /**
     * @param {any[]} ops
     * @param {unknown} expectedRevision
     */
    mutate: async (ops, expectedRevision) => { mutateCalls.push({ ops: structuredClone(ops), expectedRevision }); return true },
  }
  const ownForm = formFor('mm-resilience')
  const ownBase = ownForm.getSnapshot()
  ownForm.getSnapshot = () => ({ ...ownBase, value: { ...ownBase.value, maxImagePixels: 1_048_576 } })
  const { ctx, registrations, listeners } = fakeCtx({ forms: { 'llm-pi-ai': llmForm, 'mm-resilience': ownForm } })
  moduleExports.apply(ctx)
  const watch = listeners.find((entry) => entry.event === 'plugin-manager/changed')
  assert.ok(watch, 'disable-handover watch registered')
  // Enabled -> no-op.
  fakeCtx.bundles = [{ name: 'dsh-mm-resilience', enabled: true }]
  watch.listener()
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(mutateCalls.length, 0, 'enabled: no writes')
  // Disabled -> guarded unset: sz (ours) reverts, zai (manual) survives.
  fakeCtx.bundles = [{ name: 'dsh-mm-resilience', enabled: false }]
  watch.listener()
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(mutateCalls.length, 1)
  assert.deepEqual(mutateCalls[0].ops, [{ op: 'unset', path: ['providers', 'sz', 'requestImagePixelBudget'] }])
  assert.equal(mutateCalls[0].expectedRevision, 4)
})

/** Fixture for the dual-form gateway tests: an llm form whose sz row equals
 * the committed budget (plugin-owned, must revert) and whose zai row diverged
 * (manual, must survive), plus the own form's committed 1_048_576. */
function dualFormFixture() {
  /** @type {any[]} */
  const mutateCalls = []
  const llmForm = {
    getSnapshot: () => ({
      status: 'ready', revision: 4, writable: true,
      value: { providers: { sz: { requestImagePixelBudget: 1_048_576 }, zai: { requestImagePixelBudget: 262_144 } } },
      user: { providers: { sz: { requestImagePixelBudget: 1_048_576 }, zai: { requestImagePixelBudget: 262_144 } } },
      base: { providers: { sz: { requestImagePixelBudget: 4_194_304 }, zai: { requestImagePixelBudget: 4_194_304 } } },
    }),
    subscribe: () => () => {},
    /**
     * @param {any[]} ops
     * @param {unknown} expectedRevision
     */
    mutate: async (ops, expectedRevision) => { mutateCalls.push({ ops: structuredClone(ops), expectedRevision }); return true },
  }
  const ownForm = formFor('mm-resilience')
  const ownBase = ownForm.getSnapshot()
  ownForm.getSnapshot = () => ({ ...ownBase, value: { ...ownBase.value, maxImagePixels: 1_048_576 } })
  return { mutateCalls, llmForm, ownForm }
}

/** One handover tick with console.warn captured: the channel's own catch is
 * warn-only, so an empty capture proves the fallback itself absorbed the
 * arity error and no other throw reached the outer path. */
/**
 * @param {() => void} listener
 */
async function tickHandover(listener) {
  /** @type {any[][]} */
  const warns = []
  const original = console.warn
  console.warn = /** @param {any[]} args */ (...args) => { warns.push(args) }
  try {
    listener()
    await new Promise((resolve) => setTimeout(resolve, 10))
  } finally {
    console.warn = original
  }
  return warns
}

test('disable handover: 0.3 gateway (single-argument listBundles) — listBundles({}) completes the handover, no fallback, no warn', async () => {
  const { moduleExports } = await loadClient()
  const { mutateCalls, llmForm, ownForm } = dualFormFixture()
  /** @type {number[]} */
  const argCounts = []
  /** @param {...any} args */
  const listBundles = async (...args) => {
    argCounts.push(args.length)
    // 0.3 gateway shape: exactly one argument (options); anything else gets
    // the real prepareInvocation message (dsh-v0.3.0-rc.1
    // packages/api/gateway/src/client/index.ts, a plain Error — not a
    // TypeError — thrown before any wire traffic).
    if (args.length !== 1) throw new Error(`client api: pluginManager/listBundles expected 1 argument(s), got ${args.length}`)
    return [{ name: 'dsh-mm-resilience', enabled: false }]
  }
  const { ctx, listeners } = fakeCtx({ forms: { 'llm-pi-ai': llmForm, 'mm-resilience': ownForm }, listBundles })
  moduleExports.apply(ctx)
  const watch = listeners.find((entry) => entry.event === 'plugin-manager/changed')
  assert.ok(watch, 'disable-handover watch registered')
  const warns = await tickHandover(watch.listener)
  assert.deepEqual(argCounts, [1], 'exactly one call, in the 0.3 form; the fallback never fired')
  assert.equal(mutateCalls.length, 1, 'handover completed: guarded unset issued')
  assert.deepEqual(mutateCalls[0].ops, [{ op: 'unset', path: ['providers', 'sz', 'requestImagePixelBudget'] }])
  assert.deepEqual(warns, [], 'warn-only outer catch never reached')
})

test('disable handover: 0.2 gateway (zero-argument listBundles) — arity fallback retries listBundles() and the handover still completes', async () => {
  const { moduleExports } = await loadClient()
  const { mutateCalls, llmForm, ownForm } = dualFormFixture()
  /** @type {number[]} */
  const argCounts = []
  /** @param {...any} args */
  const listBundles = async (...args) => {
    argCounts.push(args.length)
    // 0.2 gateway shape: zero arguments, same prepareInvocation message
    // (dsh-v0.2.2-rc.5 packages/api/gateway/src/client/index.ts).
    if (args.length !== 0) throw new Error(`client api: pluginManager/listBundles expected 0 argument(s), got ${args.length}`)
    return [{ name: 'dsh-mm-resilience', enabled: false }]
  }
  const { ctx, listeners } = fakeCtx({ forms: { 'llm-pi-ai': llmForm, 'mm-resilience': ownForm }, listBundles })
  moduleExports.apply(ctx)
  const watch = listeners.find((entry) => entry.event === 'plugin-manager/changed')
  assert.ok(watch, 'disable-handover watch registered')
  const warns = await tickHandover(watch.listener)
  assert.deepEqual(argCounts, [1, 0], 'first (0.3) form rejected by the arity Error, second (0.2) form accepted')
  assert.equal(mutateCalls.length, 1, 'handover completed through the fallback read')
  assert.deepEqual(mutateCalls[0].ops, [{ op: 'unset', path: ['providers', 'sz', 'requestImagePixelBudget'] }])
  assert.equal(mutateCalls[0].expectedRevision, 4)
  assert.deepEqual(warns, [], 'fallback absorbed the arity error; warn-only outer catch never reached')
})

test('fan-out: set ops to every provider route, revision-fenced with one conflict retry', async () => {
  const { moduleExports } = await loadClient()
  /** @type {any[]} */
  const calls = []
  let revision = 3
  let failOnce = true
  const llmForm = {
    getSnapshot: () => ({ status: 'ready', revision, value: { providers: { sz: {}, openai: {} } } }),
    subscribe: () => () => {},
    /**
     * @param {any} ops
     * @param {number} [expectedRevision]
     */
    mutate: async (ops, expectedRevision) => {
      calls.push({ ops, expectedRevision })
      if (failOnce && expectedRevision === 3) {
        failOnce = false
        revision = 4
        return false
      }
      if (expectedRevision !== revision) return false
      revision += 1
      return true
    },
  }
  const result = await moduleExports.fanOutPixelBudget({ configForms: { get: /** @param {string} ns */ (ns) => (ns === 'llm-pi-ai' ? llmForm : undefined) } }, 262144)
  assert.equal(result.ok, true)
  assert.equal(result.count, 2)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[1].ops, [
    { op: 'set', path: ['providers', 'sz', 'requestImagePixelBudget'], value: 262144 },
    { op: 'set', path: ['providers', 'openai', 'requestImagePixelBudget'], value: 262144 },
  ])
  assert.equal(calls[1].expectedRevision, 4)
})

test('fan-out: budget === null emits UNSET ops (restore-official path)', async () => {
  const { moduleExports } = await loadClient()
  const llmForm = formFor('llm-pi-ai')
  const result = await moduleExports.fanOutPixelBudget({ configForms: { get: /** @param {string} ns */ (ns) => (ns === 'llm-pi-ai' ? llmForm : undefined) } }, null)
  assert.equal(result.ok, true)
  assert.equal(result.count, 2)
  assert.deepEqual(llmForm.mutateCalls[0].ops, [
    { op: 'unset', path: ['providers', 'sz', 'requestImagePixelBudget'] },
    { op: 'unset', path: ['providers', 'openai', 'requestImagePixelBudget'] },
  ])
  assert.equal(llmForm.getSnapshot().value.providers.sz.requestImagePixelBudget, undefined, 'override deleted → official default re-inherited')
})

test('fan-out: honest skips for missing namespace / no providers / repeated conflict', async () => {
  const { moduleExports } = await loadClient()
  assert.deepEqual(await moduleExports.fanOutPixelBudget({ configForms: { get: () => undefined } }, 1), { ok: false, reason: 'unavailable' })
  const empty = formFor('llm-pi-ai')
  empty.getSnapshot = () => ({ status: 'ready', revision: 1, value: { providers: {} }, writable: true })
  assert.deepEqual(await moduleExports.fanOutPixelBudget({ configForms: { get: () => empty } }, 1), { ok: false, reason: 'no-providers' })
  const alwaysConflict = {
    getSnapshot: () => ({ status: 'ready', revision: 9, value: { providers: { a: {} } } }),
    subscribe: () => () => {},
    mutate: /** @param {any} ops @param {number} rev */ async (ops, rev) => false,
  }
  /** @type {any[]} */
  const calls2 = []
  alwaysConflict.mutate = async (ops, rev) => { calls2.push(rev); return false }
  assert.deepEqual(
    await moduleExports.fanOutPixelBudget({ configForms: { get: () => alwaysConflict } }, 42),
    { ok: false, reason: 'conflict' },
  )
  assert.equal(calls2.length, 2)
})
