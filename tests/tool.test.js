/**
 * The `mm_view_image` re-view tool and its dual-line registration adapter.
 *
 * @module dsh-mm-resilience/tests/tool.test
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import { createViewImageTool, registerViewImageTool } from '../src/tool.js'

/** @param {string} attachmentId */
const ref = (attachmentId) => ({ attachmentId, mediaType: 'image/png', width: 10, height: 20, bytes: 5, name: 'shot.png' })

/**
 * @param {Map<string, { text: string, provider: string, model: string }>} [entries]
 */
function fakeDescriber(entries = new Map()) {
  return {
    /**
     * @param {{ attachmentId: string }[]} refs
     */
    async describeImages(refs) {
      const out = new Map()
      for (const r of refs) if (entries.has(r.attachmentId)) out.set(r.attachmentId, entries.get(r.attachmentId))
      return out
    },
  }
}

/**
 * @param {{ capable?: boolean }} [options]
 */
function fakeLlm({ capable = true } = {}) {
  /** @type {string[]} */
  const resolveModelInfoCalls = []
  return {
    resolveModelInfoCalls,
    /**
     * @param {string} provider
     * @param {string} model
     */
    async resolveModelInfo(provider, model) {
      resolveModelInfoCalls.push(`${provider}/${model}`)
      return { inputModalities: capable ? ['text', 'image'] : ['text'] }
    },
  }
}

/** Capability lookups the test resolves by hand, to control check ordering. */
function deferredLlm() {
  /** @type {{ route: string, resolve(info: { inputModalities?: string[] }): void }[]} */
  const pending = []
  return {
    pending,
    /**
     * @param {string} provider
     * @param {string} model
     */
    resolveModelInfo(provider, model) {
      return new Promise((resolve) => pending.push({ route: `${provider}/${model}`, resolve }))
    },
  }
}

/**
 * @param {{ messages?: any[], header?: { config?: { provider?: unknown, model?: unknown } } | null, options?: { [key: string]: unknown } }} [spec]
 */
function fakeExec({ messages = [], header, options } = {}) {
  return {
    callId: 'call-1',
    signal: new AbortController().signal,
    agent: {
      options: options ?? {},
      session: {
        requestHeader: () => header,
        deriveMessages: () => messages,
      },
    },
  }
}

/**
 * An Agent whose route is readable and mutable through model.current().
 * @param {{ provider: string, model: string } | null} [route]
 * @param {string} [id]
 */
function fakeAgent(route = { provider: 'sz', model: 'vl' }, id = 'sess-1') {
  const agent = {
    id,
    route,
    model: { current: () => (agent.route === null ? undefined : { ...agent.route }) },
  }
  return agent
}

/**
 * A 0.3-line host context: ctx.tools.include + ctx.agents + effects.
 * @param {{ llm?: object, agents?: (import('../src/tool.js').RouteBearer & { id: string })[] }} [options]
 */
function fakeHostContext({ llm = fakeLlm(), agents = [] } = {}) {
  /** @type {Map<string, (...args: any[]) => any>} */
  const listeners = new Map()
  /** @type {any[]} */
  const included = []
  /** @type {any[]} */
  const registered = []
  /** @type {{ label?: string, dispose: () => void }[]} */
  const effects = []
  /** @type {Omit<import('../src/tool.js').HostContext, 'llm'>} */
  const ctx = {
    /**
     * @param {string} event
     * @param {(...args: any[]) => any} listener
     */
    on(event, listener) {
      listeners.set(event, listener)
      return () => listeners.delete(event)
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
    tools: {
      /**
       * @param {object} registry
       */
      include(registry) {
        included.push(registry)
        return () => {}
      },
      /**
       * @param {object} definition
       * @param {object} [options]
       */
      register(definition, options) {
        registered.push({ definition, options })
        return () => {}
      },
    },
    agents: { list: () => agents, get: (id) => agents.find((agent) => agent.id === id) },
  }
  return { ctx, listeners, included, registered, effects }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * @param {{ llm?: ReturnType<typeof fakeLlm> | ReturnType<typeof deferredLlm>, describer?: ReturnType<typeof fakeDescriber> }} [overrides]
 */
const tool = (overrides = {}) => createViewImageTool({
  llm: fakeLlm(),
  describer: fakeDescriber(new Map([['a', { text: '红色按钮', provider: 'sz', model: 'vl' }]])),
  ...overrides,
})

test('definition: name, read_image disambiguation, output contract, concurrency-safe', () => {
  const definition = tool()
  assert.equal(definition.name, 'mm_view_image')
  assert.match(definition.description, /read_image/)
  assert.match(definition.description, /attachmentId/)
  assert.equal(typeof definition.output.schema, 'object')
  assert.equal(typeof definition.output.render, 'function')
  assert.equal(typeof definition.execute, 'function')
  assert.equal(definition.isConcurrencySafe(), true)
  assert.equal(typeof definition.timeoutMs, 'number')
  assert.deepEqual(Object.keys(definition.parameters.properties), ['attachmentId'])
})

test('when (0.2 register condition): exposes the tool only on image-capable routes', async () => {
  const capable = tool()
  assert.equal(await capable.whenHandler({ modelSelection: { provider: 'sz', model: 'vl' }, signal: new AbortController().signal }), true)
  const textOnly = tool({ llm: fakeLlm({ capable: false }) })
  assert.equal(await textOnly.whenHandler({ modelSelection: { provider: 'sz', model: 't' }, signal: new AbortController().signal }), false)
})

test('registration (0.2 fallback): dual-parameter register carries the when condition', () => {
  const { ctx, registered } = fakeHostContext()
  delete ctx.tools.include // 0.2-line ToolsService has no include()
  const returned = registerViewImageTool(ctx, { llm: fakeLlm(), describer: fakeDescriber() })
  assert.equal(returned, undefined)
  assert.equal(registered.length, 1)
  assert.equal(registered[0].definition.name, 'mm_view_image')
  assert.equal(typeof registered[0].options.when, 'function')
})

test('registration (0.3): includes a per-Agent registry and never dual-registers', async () => {
  const { ctx, included, registered } = fakeHostContext({ agents: [fakeAgent()] })
  const registry = registerViewImageTool(ctx, { llm: fakeLlm(), describer: fakeDescriber() })
  assert.ok(registry, 'returns the per-Agent registry')
  assert.equal(included.length, 1)
  assert.equal(included[0], registry)
  assert.equal(registered.length, 0)
  await flush()
})

test('0.3 gating positive: an image-capable Agent sees mm_view_image in the registry', async () => {
  const agent = fakeAgent()
  const { ctx } = fakeHostContext({ agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm: fakeLlm({ capable: true }), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  await flush()
  const definition = registry.get('mm_view_image', agent)
  assert.ok(definition, 'capable route: tool added for the Agent')
  assert.equal(definition.name, 'mm_view_image')
  assert.deepEqual(registry.getAll(agent).map((entry) => entry.name), ['mm_view_image'])
})

test('0.3 gating negative: a non-multimodal modelSelection keeps the tool out of the registry', async () => {
  const agent = fakeAgent({ provider: 'sz', model: 'txt' })
  const { ctx } = fakeHostContext({ agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm: fakeLlm({ capable: false }), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  await flush()
  assert.equal(registry.get('mm_view_image', agent), undefined, 'text-only route: the model never sees the tool')
  assert.deepEqual(registry.getAll(agent), [])
})

test('0.3 gating negative: an Agent without a resolvable route stays hidden', async () => {
  const agent = fakeAgent(null)
  const { ctx } = fakeHostContext({ agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm: fakeLlm({ capable: true }), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  await flush()
  assert.equal(registry.get('mm_view_image', agent), undefined)
  assert.deepEqual(registry.getAll(agent), [])
})

test('0.3 unscoped view: the registry lists the tool for catalogs and conflict checks', () => {
  const { ctx } = fakeHostContext()
  const registry = registerViewImageTool(ctx, { llm: fakeLlm(), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  assert.deepEqual(registry.getAll().map((entry) => entry.name), ['mm_view_image'])
  const unscoped = registry.get('mm_view_image')
  assert.ok(unscoped, 'unscoped view resolves the tool')
  assert.equal(unscoped.name, 'mm_view_image')
})

test('0.3 hook agent/created: a new Agent is checked', async () => {
  const { ctx, listeners } = fakeHostContext()
  const registry = registerViewImageTool(ctx, { llm: fakeLlm(), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  const created = listeners.get('agent/created')
  assert.ok(created, 'agent/created listener registered')
  const agent = fakeAgent()
  await created({ agent })
  assert.ok(registry.get('mm_view_image', agent), 'created Agent awaits its first answer')
})

test('0.3 hook model/selection: a route change re-checks the Agent', async () => {
  const llm = fakeLlm()
  const agent = fakeAgent({ provider: 'sz', model: 'vl' })
  const { ctx, listeners } = fakeHostContext({ llm, agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm, describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  const sessionEvent = listeners.get('session/event')
  assert.ok(sessionEvent, 'session/event listener registered')
  await flush()
  agent.route = { provider: 'sz', model: 'vl2' }
  sessionEvent({ id: agent.id }, { type: 'model/selection' })
  await flush()
  assert.ok(llm.resolveModelInfoCalls.includes('sz/vl2'), 're-check names the new route')
  assert.ok(registry.get('mm_view_image', agent), 'capable new route: tool re-added')
})

test('0.3 hook dedupe: a recorded selection with the same route skips the re-check', async () => {
  const llm = fakeLlm()
  const agent = fakeAgent()
  const { ctx, listeners } = fakeHostContext({ llm, agents: [agent] })
  registerViewImageTool(ctx, { llm, describer: fakeDescriber() })
  const sessionEvent = listeners.get('session/event')
  assert.ok(sessionEvent, 'session/event listener registered')
  await flush()
  const before = llm.resolveModelInfoCalls.length
  sessionEvent({ id: agent.id }, { type: 'model/selection' })
  sessionEvent({ id: agent.id }, { type: 'request/header' })
  await flush()
  assert.equal(llm.resolveModelInfoCalls.length, before, 'same provider+model pair: no redundant capability lookup')
})

test('0.3 hook agent-preset/selected: re-checks even when the route is unchanged', async () => {
  const llm = fakeLlm()
  const agent = fakeAgent()
  const { ctx, listeners } = fakeHostContext({ llm, agents: [agent] })
  registerViewImageTool(ctx, { llm, describer: fakeDescriber() })
  const sessionEvent = listeners.get('session/event')
  assert.ok(sessionEvent, 'session/event listener registered')
  await flush()
  const before = llm.resolveModelInfoCalls.length
  sessionEvent({ id: agent.id }, { type: 'agent-preset/selected' })
  await flush()
  assert.equal(llm.resolveModelInfoCalls.length, before + 1, 'preset selection always re-checks')
})

test('0.3 concurrency: a newer check discards an older answer for the same Agent', async () => {
  const llm = deferredLlm()
  const agent = fakeAgent({ provider: 'sz', model: 'vl' })
  const { ctx, listeners } = fakeHostContext({ llm, agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm, describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  const sessionEvent = listeners.get('session/event')
  assert.ok(sessionEvent, 'session/event listener registered')
  // Load-time check for sz/vl is pending; the route then changes and a newer
  // check starts before the older one resolved.
  agent.route = { provider: 'sz', model: 'vl2' }
  sessionEvent({ id: agent.id }, { type: 'model/selection' })
  assert.equal(llm.pending.length, 2)
  llm.pending[1].resolve({ inputModalities: ['text', 'image'] })
  await flush()
  assert.ok(registry.get('mm_view_image', agent), 'newer capable answer applies')
  llm.pending[0].resolve({ inputModalities: ['text'] })
  await flush()
  assert.ok(registry.get('mm_view_image', agent), 'older superseded answer is discarded')
})

test('0.3 unload: an answer settling after dispose is dropped', async () => {
  const llm = deferredLlm()
  const agent = fakeAgent({ provider: 'sz', model: 'vl' })
  const { ctx, listeners, effects } = fakeHostContext({ llm, agents: [agent] })
  const registry = registerViewImageTool(ctx, { llm, describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  const sessionEvent = listeners.get('session/event')
  assert.ok(sessionEvent, 'session/event listener registered')
  const checksEffect = effects.find((entry) => entry.label === 'mm-resilience: view-image agent checks')
  assert.ok(checksEffect, 'checks effect registered')
  checksEffect.dispose()
  agent.route = { provider: 'sz', model: 'vl2' }
  sessionEvent({ id: agent.id }, { type: 'model/selection' })
  assert.equal(llm.pending.length, 2)
  llm.pending[1].resolve({ inputModalities: ['text', 'image'] })
  llm.pending[0].resolve({ inputModalities: ['text', 'image'] })
  await flush()
  assert.equal(registry.get('mm_view_image', agent), undefined, 'answers after unload never mutate the registry')
})

test('registry contract: set() rejects unregistered names', () => {
  const { ctx } = fakeHostContext()
  const registry = registerViewImageTool(ctx, { llm: fakeLlm(), describer: fakeDescriber() })
  assert.ok(registry, '0.3 host returns the registry')
  assert.throws(() => registry.set(fakeAgent(), ['not_a_tool']), /unregistered/)
})

test('execute: refuses without a resolvable route', async () => {
  const definition = tool()
  await assert.rejects(
    () => definition.execute({ attachmentId: 'a' }, fakeExec({})),
    /route could not be resolved/,
  )
})

test('execute: refuses on text-only routes (execute-time strict gate)', async () => {
  const definition = tool({ llm: fakeLlm({ capable: false }) })
  const exec = fakeExec({ header: { config: { provider: 'sz', model: 'txt' } } })
  await assert.rejects(
    () => definition.execute({ attachmentId: 'a' }, exec),
    /does not declare image input/,
  )
})

test('execute: unknown attachmentId is a structured refusal', async () => {
  const definition = tool()
  const exec = fakeExec({ header: { config: { provider: 'sz', model: 'vl' } }, messages: [] })
  await assert.rejects(
    () => definition.execute({ attachmentId: 'nope' }, exec),
    /no archived image with attachmentId "nope"/,
  )
})

test('execute: resolves the ref from the surface (offloaded blocks included) and returns the described value', async () => {
  const definition = tool()
  const exec = fakeExec({
    header: { config: { provider: 'sz', model: 'vl' } },
    messages: [
      { id: 'm1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '看' }, { type: 'image', attachment: ref('a'), offloaded: true }] },
    ],
  })
  const value = await definition.execute({ attachmentId: 'a' }, exec)
  assert.equal(value.attachmentId, 'a')
  assert.equal(value.description, '红色按钮')
  assert.equal(value.provider, 'sz')
  assert.equal(value.model, 'vl')
  assert.equal(value.width, 10)
  assert.equal(value.mediaType, 'image/png')
})

test('execute: failed describe still returns the image with an honest empty description', async () => {
  const definition = tool({ describer: fakeDescriber() })
  const exec = fakeExec({ header: { config: { provider: 'sz', model: 'vl' } }, messages: [
    { id: 'm1', role: 'user', source: { kind: 'user' }, content: [{ type: 'image', attachment: ref('b') }] },
  ] })
  const value = await definition.execute({ attachmentId: 'b' }, exec)
  assert.equal(value.description, '')
  assert.equal(value.attachmentId, 'b')
})

test('render: one settled result — description text block then the image block', () => {
  const definition = tool()
  const value = { attachmentId: 'a', description: '红色按钮', provider: 'sz', model: 'vl', mediaType: 'image/png', width: 10, height: 20, bytes: 5, name: 'shot.png' }
  /** @type {any[]} */ const blocks = definition.output.render({ attachmentId: 'a' }, value)
  assert.equal(blocks.length, 2)
  assert.equal(blocks[0].type, 'text')
  assert.match(blocks[0].text, /红色按钮/)
  assert.match(blocks[0].text, /mm_view_image/)
  assert.equal(blocks[1].type, 'image')
  assert.equal(blocks[1].attachment.attachmentId, 'a')
  assert.equal(blocks[1].offloaded, undefined)
})

test('render: empty description renders the honest unavailable line', () => {
  const definition = tool()
  /** @type {any[]} */ const blocks = definition.output.render({ attachmentId: 'a' }, { attachmentId: 'a', description: '', provider: '', model: '', mediaType: 'image/png', width: 1, height: 1, bytes: 1 })
  assert.match(blocks[0].text, /描述不可用/)
})
