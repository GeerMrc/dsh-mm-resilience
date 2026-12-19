/**
 * Host-half entry wiring: the pre-step archive listener (egress pass +
 * hybrid claimed-batch rewrite with bounded describe on the session's own
 * route) and the conditional mm_view_image registration. The bundle's
 * Plugins-page switch is the only on/off — apply registers everything
 * unconditionally and no per-event enable gate exists.
 *
 * @module dsh-mm-resilience/tests/entry.test
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import { apply, Config, name } from '../src/index.js'

/** @param {string} attachmentId */
const ref = (attachmentId) => ({ attachmentId, mediaType: 'image/png', width: 10, height: 10, bytes: 5 })

/**
 * @param {{ capable?: boolean }} [options]
 */
function fakeLlm({ capable = true } = {}) {
  return {
    async resolveModelInfo() {
      return { inputModalities: capable ? ['text', 'image'] : ['text'] }
    },
    async *stream() {
      yield { type: 'text-delta', index: 0, text: '描述X' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    },
  }
}

/**
 * @param {{ llm?: ReturnType<typeof fakeLlm>, settings?: import('../src/handover.js').SettingsService }} [options]
 */
function fakeContext({ llm = fakeLlm(), settings } = {}) {
  /** @type {Map<string, (...args: any[]) => any>} */
  const listeners = new Map()
  /** @type {any[]} */
  const registeredTools = []
  /** @type {{ label?: string, dispose: () => void }[]} */
  const effects = []
  /** @type {import('../src/tool.js').HostContext & { listeners: Map<string, (...args: any[]) => any>, registeredTools: any[], effects: { label?: string, dispose: () => void }[] }} */
  const ctx = {
    llm,
    listeners,
    registeredTools,
    effects,
    /**
     * @param {string} name
     */
    get: (name) => (name === 'settings' ? settings : undefined),
    /**
     * @param {string} event
     * @param {(...args: any[]) => any} listener
     */
    on(event, listener) {
      listeners.set(event, listener)
      return () => listeners.delete(event)
    },
    tools: {
      /**
       * @param {object} definition
       * @param {object} [options]
       */
      register(definition, options) {
        registeredTools.push({ definition, options })
        return () => {}
      },
    },
    /**
     * @param {() => any} fn
     * @param {string} [label]
     */
    effect(fn, label) {
      const dispose = fn()
      effects.push({ label, dispose: typeof dispose === 'function' ? dispose : () => {} })
      return () => {}
    },
  }
  return ctx
}

/** @param {string} attachmentId */
const imageMessage = (attachmentId) => ({
  id: `m-${attachmentId}`,
  role: 'user',
  source: { kind: 'user' },
  content: [{ type: 'text', text: '看图' }, { type: 'image', attachment: ref(attachmentId) }],
})

/**
 * @param {ReturnType<typeof fakeContext>} ctx
 * @param {{ [key: string]: unknown }} [payloadOverrides]
 * @param {{ messages?: any[] }} [decisionOverrides]
 */
async function runPreStep(ctx, payloadOverrides = {}, decisionOverrides = {}) {
  const listener = ctx.listeners.get('agent/pre-step')
  assert.ok(listener, 'pre-step listener registered')
  const payload = {
    agent: null,
    messages: [],
    turn: 1,
    step: 1,
    signal: new AbortController().signal,
    modelSelection: { provider: 'sz', model: 'vl' },
    ...payloadOverrides,
  }
  const next = async () => ({ kind: 'enter', messages: decisionOverrides.messages ?? [imageMessage('a')] })
  return listener(payload, next)
}

test('apply (0.2 wiring): pre-step listener + dual-parameter when-gated register', () => {
  const ctx = fakeContext()
  apply(ctx, {})
  assert.ok(ctx.listeners.has('agent/pre-step'))
  assert.equal(ctx.registeredTools.length, 1)
  assert.equal(ctx.registeredTools[0].definition.name, 'mm_view_image')
  assert.equal(typeof ctx.registeredTools[0].options.when, 'function')
})

test('apply (0.3 wiring): the tool rides ctx.tools.include, never dual-register', async () => {
  const agent = {
    id: 'sess-1',
    route: { provider: 'sz', model: 'vl' },
    model: { current() { return agent.route === null ? undefined : { ...agent.route } } },
  }
  /** @type {Map<string, (...args: any[]) => any>} */
  const listeners = new Map()
  /** @type {any[]} */
  const registeredTools = []
  /** @type {any[]} */
  const includedRegistries = []
  /** @type {{ label?: string, dispose: () => void }[]} */
  const effects = []
  /** @type {import('../src/tool.js').HostContext & { listeners: Map<string, (...args: any[]) => any>, registeredTools: any[], includedRegistries: any[], effects: { label?: string, dispose: () => void }[] }} */
  const ctx = {
    llm: fakeLlm(),
    listeners,
    registeredTools,
    includedRegistries,
    effects,
    get: () => undefined,
    /**
     * @param {string} event
     * @param {(...args: any[]) => any} listener
     */
    on(event, listener) {
      listeners.set(event, listener)
      return () => listeners.delete(event)
    },
    tools: {
      /**
       * @param {object} registry
       */
      include(registry) {
        includedRegistries.push(registry)
        return () => {}
      },
      /**
       * @param {object} definition
       * @param {object} [options]
       */
      register(definition, options) {
        registeredTools.push({ definition, options })
        return () => {}
      },
    },
    agents: { list: () => [agent], get: (id) => (id === agent.id ? agent : undefined) },
    /**
     * @param {() => any} fn
     * @param {string} [label]
     */
    effect(fn, label) {
      const dispose = fn()
      effects.push({ label, dispose: typeof dispose === 'function' ? dispose : () => {} })
      return () => {}
    },
  }
  apply(ctx, {})
  assert.ok(ctx.listeners.has('agent/pre-step'))
  assert.equal(registeredTools.length, 0, 'no dual-parameter register on the 0.3 line')
  assert.equal(includedRegistries.length, 1)
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.ok(includedRegistries[0].get('mm_view_image', agent), 'capable Agent sees the tool in the included registry')
})

test('pre-step: user message stays native (offloaded mark only) + one context message carries descriptions', async () => {
  const ctx = fakeContext()
  apply(ctx, {})
  const decision = await runPreStep(ctx)
  assert.equal(decision.kind, 'enter')
  // User message: original shape — no tag block inserted.
  const userMessage = decision.messages[0]
  assert.equal(userMessage.content.length, 2)
  assert.deepEqual(userMessage.content.map(/** @param {any} b */ (b) => b.type), ['text', 'image'])
  assert.equal(userMessage.content[1].offloaded, true)
  assert.equal(userMessage.source.kind, 'user')
  // Context message: official injection classification.
  const archive = decision.messages[1]
  assert.equal(archive.role, 'user')
  assert.equal(archive.source.kind, 'mm-resilience-image-archive')
  assert.equal(archive.source.form, 'notice')
  assert.match(archive.content[0].text, /机器解析（sz\/vl/)
})

test('pre-step: reject decisions pass through untouched', async () => {
  const ctx = fakeContext()
  apply(ctx, {})
  const listener = ctx.listeners.get('agent/pre-step')
  assert.ok(listener, 'pre-step listener registered')
  const decision = await listener(
    { agent: null, messages: [], turn: 1, step: 1, signal: new AbortController().signal, modelSelection: { provider: 'sz', model: 'vl' } },
    async () => ({ kind: 'reject' }),
  )
  assert.deepEqual(decision, { kind: 'reject' })
})

test('pre-step: egress failures are tolerated and the rewrite still applies', async () => {
  const ctx = fakeContext()
  apply(ctx, {})
  const session = {
    surface: { nodes: [1] },
    eventAt: () => {
      throw new Error('storage hiccup')
    },
    append: () => {},
  }
  const decision = await runPreStep(ctx, { agent: { session } })
  assert.equal(decision.messages[0].content[1].offloaded, true)
})

test('pre-step: text-only route archives with NO context message (zero front-end footprint)', async () => {
  const ctx = fakeContext({ llm: fakeLlm({ capable: false }) })
  apply(ctx, {})
  const decision = await runPreStep(ctx)
  assert.equal(decision.messages[0].content[1].offloaded, true)
  assert.equal(decision.messages.length, 1, 'no archive row when nothing was described')
})

test('pre-step: runtime-context messages are left for the loop to re-project', async () => {
  const ctx = fakeContext()
  apply(ctx, {})
  const runtimeContextMessage = {
    id: 'rc',
    role: 'user',
    source: { kind: 'runtime-context' },
    content: [{ type: 'image', attachment: ref('rc-img') }],
  }
  const decision = await runPreStep(ctx, {}, { messages: [runtimeContextMessage, imageMessage('a')] })
  assert.equal(decision.messages[0], runtimeContextMessage)
  assert.equal(decision.messages[1].content[1].offloaded, true)
  assert.equal(decision.messages[2].source.kind, 'mm-resilience-image-archive', 'archive row still follows described images')
})

test('liveness: editing maxDescribedPerMessage on the live config object takes effect on the next event', async () => {
  const config = { maxDescribedPerMessage: 20, describeConcurrency: 4, maxImagePixels: 4_194_304 }
  const ctx = fakeContext()
  apply(ctx, config)
  const twoImages = imageMessage('a')
  twoImages.content = [...twoImages.content, { type: 'image', attachment: ref('b') }]
  const listener = ctx.listeners.get('agent/pre-step')
  assert.ok(listener, 'pre-step listener registered')
  const payload = {
    agent: null, messages: [], turn: 1, step: 1,
    signal: new AbortController().signal,
    modelSelection: { provider: 'sz', model: 'vl' },
  }
  const invoke = () => listener(payload, async () => ({ kind: 'enter', messages: [twoImages] }))

  const full = await invoke()
  const fullRow = full.messages[1]
  assert.equal(fullRow.source.kind, 'mm-resilience-image-archive', 'archive row present')
  assert.match(fullRow.content[0].text, /a/, 'cap 20: first image described')
  assert.match(fullRow.content[0].text, /b/, 'cap 20: second image described too')


  config.maxDescribedPerMessage = 1
  const capped = await invoke()
  const archiveRow = capped.messages[1]
  assert.equal(archiveRow.source.kind, 'mm-resilience-image-archive')
  assert.match(archiveRow.content[0].text, /机器解析/, 'live cap 1: only the first image described')
  assert.equal(archiveRow.content[0].text.includes(') b '), false, 'second image absent from the row')
})

test('handover: apply reconciles takeover; dispose reverts to official default', async () => {
  const DEFAULT = 4_194_304
  /** @type {any[]} */
  const calls = []
  // Stateful fake: mutate applies ops into the user layer describe projects.
  /** @type {{ providers: { [route: string]: { requestImagePixelBudget?: number } }, userProviders: { [route: string]: { [field: string]: unknown } } }} */
  const state = { providers: { sz: { requestImagePixelBudget: DEFAULT } }, userProviders: {} }
  const settings = {
    describe: () => [{
      ns: 'llm-pi-ai',
      revision: 11,
      value: { providers: state.providers },
      user: { providers: state.userProviders },
      base: { providers: { sz: { requestImagePixelBudget: DEFAULT } } },
    }],
    /**
     * @param {string} ns
     * @param {any[]} ops
     * @param {unknown} revision
     */
    mutate: async (ns, ops, revision) => {
      calls.push({ ns, ops, revision })
      for (const op of ops) {
        const [, route, field] = op.path
        state.userProviders[route] ??= {}
        if (op.op === 'set') state.userProviders[route][field] = op.value
        else delete state.userProviders[route][field]
      }
    },
  }
  const config = { maxImagePixels: 1_048_576, maxDescribedPerMessage: 20, describeConcurrency: 4 }

  // Custom budget: apply fills the absent sz row (takeover).
  let ctx = fakeContext({ settings })
  apply(ctx, config)
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.deepEqual(calls, [{ ns: 'llm-pi-ai', revision: 11, ops: [{ op: 'set', path: ['providers', 'sz', 'requestImagePixelBudget'], value: 1_048_576 }] }])

  // Disable (fiber destroy): the row we just applied (still equal to our
  // value) is handed back to the official default.
  const dispose = ctx.effects.find((entry) => entry.label === 'mm-resilience: pixel-budget handover')?.dispose
  assert.ok(dispose, 'handover dispose effect registered')
  dispose()
  await new Promise((resolve) => setTimeout(resolve, 0))
  const lastCall = calls.at(-1)
  assert.ok(lastCall, 'handover issued its revert write')
  assert.deepEqual(lastCall.ops, [{ op: 'unset', path: ['providers', 'sz', 'requestImagePixelBudget'] }])
  assert.equal(state.userProviders.sz?.requestImagePixelBudget, undefined, 'row returned to official inherit')

  // Default budget: apply performs no takeover write (no churn on restart);
  // a second disable with the default effective finds no matching row.
  calls.length = 0
  ctx = fakeContext({ settings })
  apply(ctx, { ...config, maxImagePixels: DEFAULT })
  await new Promise((resolve) => setTimeout(resolve, 0))
  const secondDispose = ctx.effects.find((entry) => entry.label === 'mm-resilience: pixel-budget handover')?.dispose
  assert.ok(secondDispose, 'second handover dispose effect registered')
  secondDispose()
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(calls.length, 0)
})

test('exports: plugin surface (name + apply + schemastery Config with official defaults)', async () => {
  assert.equal(name, 'dsh-mm-resilience')
  assert.equal(typeof apply, 'function')
  assert.equal(Config({}).maxImagePixels.get(), 4_194_304)
})
