/**
 * Contract-faithful integration harness: replays the REAL agent-loop ordering
 * (claim → pre-step waterfall → user/message append(surfaceOp append) →
 * request derivation) and the REAL surface replace validation rules (single
 * node, earlier seqs, content-only change, sourceEventSeqs) exactly as
 * extracted from agent.ts / surface.ts at f3803c9697, against the plugin's
 * listener. Asserts the core guarantee — from its very first request, a
 * pasted image never serializes as image bytes — plus egress, idempotence,
 * cap semantics, and plugin-disabled replayability.
 *
 * @module dsh-mm-resilience/tests/integration.test
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import { apply } from '../src/index.js'
import { createEgressState, egressLiveToolImages } from '../src/egress.js'

/**
 * @param {string} attachmentId
 * @param {{ [key: string]: unknown }} [extra]
 */
const ref = (attachmentId, extra = {}) => ({
  attachmentId, mediaType: 'image/png', width: 800, height: 600, bytes: 12345, ...extra,
})

/** Fake llm service: image-capable, describe returns a fixed text. */
/**
 * @param {{ capable?: boolean, text?: string }} [options]
 */
function fakeLlm({ capable = true, text = '一张截图：包含按钮与报错文案' } = {}) {
  /** @type {any[]} */
  const streams = []
  return {
    streams,
    async resolveModelInfo() {
      return { inputModalities: capable ? ['text', 'image'] : ['text'] }
    },
    /**
     * @param {any} options
     */
    async *stream(options) {
      streams.push(options)
      yield { type: 'text-delta', index: 0, text }
      yield { type: 'finish', reason: { kind: 'stop' } }
    },
  }
}

/**
 * Session faithful to the extracted surface contract: contiguous seq log,
 * surfaceOp append/replace validation (single current node, earlier seqs,
 * tool/result content-only rewrite, sourceEventSeqs completeness), and
 * deriveMessages() folding appends + replaces with offloaded marks carried
 * in persisted content. The event log is open fixture JSON (`any`).
 */
class HarnessSession {
  constructor() {
    /** @type {any[]} */
    this.log = []
    /** @type {{ nodes: number[] }} */
    this.surface = { nodes: [] }
  }

  /**
   * @param {number} seq
   */
  eventAt(seq) {
    return this.log[seq]
  }

  /**
   * @param {string} type
   * @param {any} data
   * @param {{ surfaceOp?: 'append' | { op: 'replace', startSeq: number, endSeq: number }, sourceEventSeqs?: number[] }} [options]
   */
  append(type, data, options) {
    const seq = this.log.length
    const event = { type, seq, time: Date.now(), data, ...(options ?? {}) }
    this.#validate(event, options)
    this.log.push(event)
    if (event.type === 'tool/result' || event.type === 'user/message' || event.type === 'assistant/message' || event.type === 'system/message') {
      const surfaceOp = options?.surfaceOp
      if (typeof surfaceOp === 'object' && surfaceOp.op === 'replace') {
        const startSeq = surfaceOp.startSeq
        this.surface.nodes = this.surface.nodes.filter((n) => n !== startSeq)
      }
      this.surface.nodes.push(seq)
    }
    return event
  }

  /**
   * @param {any} event
   * @param {{ surfaceOp?: 'append' | { op: 'replace', startSeq: number, endSeq: number }, sourceEventSeqs?: number[] }} [options]
   */
  #validate(event, options) {
    if (event.type !== 'tool/result' && event.type !== 'user/message') return
    const op = options?.surfaceOp
    if (op === undefined || op === 'append') return
    const { startSeq, endSeq } = op
    assert.ok(startSeq === endSeq, 'single-node replace only')
    assert.ok(startSeq < event.seq, 'targets earlier events')
    assert.ok(this.surface.nodes.includes(startSeq), 'target is a current surface node')
    const original = this.log[startSeq]
    assert.equal(original.type, event.type, 'replace keeps the event type')
    if (event.type === 'tool/result') {
      /**
       * @param {any} e
       */
      const rest = (e) => ({ ...e.data, message: { ...e.data.message, content: null } })
      assert.deepEqual(rest(event), rest(original), 'tool/result replace may change only content')
    }
    const refs = options?.sourceEventSeqs
    assert.ok(Array.isArray(refs) && refs.includes(startSeq), 'sourceEventSeqs cites the shadowed node')
  }

  deriveMessages() {
    // 'user/message' event data IS the message; 'tool/result' wraps it in
    // {turn, step, message} (packages/core/session/src/types.ts:308/383).
    return this.surface.nodes.map((seq) => {
      const event = this.log[seq]
      return event.type === 'user/message' ? event.data : event.data.message
    })
  }

  /** Request projection per content.ts semantics: offloaded:true image blocks
   * become placeholder text; live blocks serialize as image bytes. */
  projectRequest() {
    /**
     * @param {any} message
     */
    const blocksOf = (message) => message.content.flatMap(/** @param {any} block */ (block) => {
      if (block.type !== 'image') return [block]
      if (block.offloaded === true) return [{ type: 'text', text: `[image omitted … ${block.attachment.attachmentId}]` }]
      return [block]
    })
    return this.deriveMessages().map((message) => ({ ...message, content: blocksOf(message) }))
  }

  liveImageBlocks() {
    return this.projectRequest().flatMap(/** @param {any} m */ (m) => m.content).filter(/** @param {any} b */ (b) => b.type === 'image')
  }
}

/**
 * @param {ReturnType<typeof fakeLlm>} llm
 * @param {{ [key: string]: unknown }} [config]
 * @returns {Map<string, (...args: any[]) => any>}
 */
function makePlugin(llm, config = {}) {
  /** @type {Map<string, (...args: any[]) => any>} */
  const listeners = new Map()
  /** @type {import('../src/tool.js').HostContext} */
  const ctx = {
    llm,
    /**
     * @param {string} name
     * @param {(...args: any[]) => any} fn
     */
    on: (name, fn) => listeners.set(name, fn),
    get: () => undefined,
    /**
     * @param {() => any} fn
     */
    effect: (fn) => {
      const dispose = fn()
      return () => (typeof dispose === 'function' ? dispose() : undefined)
    },
    tools: { register: () => () => {} },
  }
  apply(ctx, config)
  return listeners
}

/** Drive one pre-step exactly like agent.ts: waterfall → append → derive. */
/**
 * @param {HarnessSession} session
 * @param {Map<string, (...args: any[]) => any>} listeners
 * @param {{ messages?: any[], modelSelection?: { provider: string, model: string } }} [options]
 */
async function runStep(session, listeners, { messages, modelSelection = { provider: 'sz', model: 'vl' } } = {}) {
  const listener = listeners.get('agent/pre-step')
  assert.ok(listener, 'pre-step listener registered')
  const claimed = messages
  const decision = await listener(
    { agent: { session }, messages: claimed, turn: 1, step: 1, signal: new AbortController().signal, modelSelection },
    async () => ({ kind: 'enter', messages: claimed }),
  )
  assert.equal(decision.kind, 'enter')
  for (const message of decision.messages) {
    session.append('user/message', message, { surfaceOp: 'append' })
  }
  return session.projectRequest()
}

test('A. paste → very first request carries zero image bytes; native bubble + context row', async () => {
  const session = new HarnessSession()
  const listeners = makePlugin(fakeLlm())
  const request = await runStep(session, listeners, {
    messages: [{
      id: 'm1', role: 'user', source: { kind: 'user' },
      content: [{ type: 'text', text: '这个报错怎么解决' }, { type: 'image', attachment: ref('sha256:a1') }],
    }],
  })
  assert.equal(session.liveImageBlocks().length, 0, 'no live image block reaches the request')
  // User message: native shape — platform placeholder in-request, no plugin text.
  const userTexts = request[0].content.filter(/** @param {any} b */ (b) => b.type === 'text').map(/** @param {any} b */ (b) => b.text).join('\n')
  assert.match(userTexts, /image omitted … sha256:a1/, 'platform placeholder for the offloaded block')
  assert.equal(userTexts.includes('机器解析'), false, 'no plugin text in the user bubble')
  const persisted = session.log[0].data.content
  assert.equal(persisted.filter(/** @param {any} b */ (b) => b.type === 'image').length, 1)
  assert.equal(persisted.find(/** @param {any} b */ (b) => b.type === 'image').offloaded, true)
  // Archive row: separate durable context message (official injection class).
  const archive = session.log[1]
  assert.equal(archive.type, 'user/message')
  assert.equal(archive.data.source.kind, 'mm-resilience-image-archive')
  assert.match(archive.data.content[0].text, /机器解析（sz\/vl，可能不准确/)
  // The model reads the description from the row on every request.
  assert.match(request[1].content[0].text, /机器解析/, 'description rides via the context row')
})

test('B. per-message cap: first image described, second archives without description', async () => {
  const session = new HarnessSession()
  const listeners = makePlugin(fakeLlm(), { maxDescribedPerMessage: { get: () => 1 } })
  await runStep(session, listeners, {
    messages: [{
      id: 'm1', role: 'user', source: { kind: 'user' },
      content: [{ type: 'image', attachment: ref('sha256:x1') }, { type: 'image', attachment: ref('sha256:x2') }],
    }],
  })
  const row = session.log.find((e) => e.data?.source?.kind === 'mm-resilience-image-archive')
  assert.match(row.data.content[0].text, /sha256:x1[\s\S]*机器解析（sz\/vl/, 'first image described in the row')
  assert.equal(row.data.content[0].text.includes('sha256:x2'), false, 'second image absent (over cap, no line)')
  assert.equal(session.liveImageBlocks().length, 0)
})

test('C. text-only route: archives without description, still zero bytes, no stream calls', async () => {
  const llm = fakeLlm({ capable: false })
  const session = new HarnessSession()
  const listeners = makePlugin(llm)
  await runStep(session, listeners, {
    messages: [{
      id: 'm1', role: 'user', source: { kind: 'user' },
      content: [{ type: 'image', attachment: ref('sha256:t1') }],
    }],
  })
  assert.equal(llm.streams.length, 0)
  assert.equal(session.liveImageBlocks().length, 0)
  assert.equal(session.log.filter((e) => e.data?.source?.kind === 'mm-resilience-image-archive').length, 0, 'no archive row at all')
})

test('D. mm_view_image result egress: next pre-step replaces, idempotent, request clean after', async () => {
  const session = new HarnessSession()
  // A prior step persisted an archived user image…
  session.append('user/message', {
    id: 'm1', role: 'user', source: { kind: 'user' },
    content: [{ type: 'image', attachment: ref('sha256:a1'), offloaded: true }],
  }, { surfaceOp: 'append' })
  // …and the model viewed it: a tool/result with live pixels (our render output).
  const toolResultSeq = session.append('tool/result', {
    turn: 1, step: 1,
    message: {
      id: 'r1', role: 'tool', source: { kind: 'tool', callId: 'call-1' }, toolCallId: 'call-1',
      content: [
        { type: 'text', text: '[mm_view_image sha256:a1] 归档描述（sz/vl）：一张截图' },
        { type: 'image', attachment: ref('sha256:a1') },
      ],
    },
  }, { surfaceOp: 'append' }).seq
  assert.equal(session.liveImageBlocks().length, 1, 'pixels present before any pre-step')

  const listeners = makePlugin(fakeLlm())
  // Step A: the pre-step FENCE keeps the result live — this request is the
  // one that carries the re-view pixels (exactly once).
  const requestA = await runStep(session, listeners, {
    messages: [{ id: 'm2', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '继续' }] }],
  })
  assert.equal(session.liveImageBlocks().length, 1, 'request A rides the re-view pixels')
  const requestATool = requestA.find(/** @param {any} m */ (m) => m.role === 'tool')
  assert.equal(requestATool.content.find(/** @param {any} b */ (b) => b.type === 'image').offloaded, undefined)
  assert.equal(session.log.filter(/** @param {any} e */ (e) => e.surfaceOp?.op === 'replace').length, 0)

  // Step B: the fence clears it — request B carries zero image bytes.
  await runStep(session, listeners, { messages: [{ id: 'm3', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '再继续' }] }] })
  assert.equal(session.liveImageBlocks().length, 0, 'egress cleared the tool-result pixels')
  const replacement = session.log.find((e) => e.surfaceOp?.op === 'replace')
  assert.equal(replacement.surfaceOp.startSeq, toolResultSeq)
  assert.deepEqual(replacement.sourceEventSeqs, [toolResultSeq])
  assert.equal(replacement.data.message.content[1].offloaded, true)
  assert.equal(replacement.data.message.content[0].text.includes('归档描述'), true, 'text kept verbatim')
  // Step C: idempotent.
  const replacesBefore = session.log.filter((e) => e.surfaceOp?.op === 'replace').length
  await runStep(session, listeners, { messages: [{ id: 'm4', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '还继续' }] }] })
  assert.equal(session.log.filter((e) => e.surfaceOp?.op === 'replace').length, replacesBefore)
})

test('E. error-turn survival: egress fires on the next press even without turn-stopping', async () => {
  const session = new HarnessSession()
  session.append('tool/result', {
    turn: 1, step: 1,
    message: {
      id: 'r1', role: 'tool', source: { kind: 'tool', callId: 'call-9' }, toolCallId: 'call-9',
      content: [{ type: 'image', attachment: ref('sha256:e1') }],
    },
  }, { surfaceOp: 'append' })
  // Turn 1 ends in ERROR — agent/turn-stopping never fires (extracted fact).
  const listeners = makePlugin(fakeLlm())
  // Press 1: rides once (fence), press 2: cleared — error turns stay covered.
  await runStep(session, listeners, {
    messages: [{ id: 'm2', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '报错中断了，请继续' }] }],
  })
  assert.equal(session.liveImageBlocks().length, 1, 'first press rides the pixels')
  await runStep(session, listeners, {
    messages: [{ id: 'm3', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '继续' }] }],
  })
  assert.equal(session.liveImageBlocks().length, 0, 'second press clears them')
})

test('F. plugin-disabled replay: the log derives without the plugin; no custom event types were emitted', async () => {
  const session = new HarnessSession()
  const listeners = makePlugin(fakeLlm())
  await runStep(session, listeners, {
    messages: [{
      id: 'm1', role: 'user', source: { kind: 'user' },
      content: [{ type: 'image', attachment: ref('sha256:f1') }],
    }],
  })
  session.append('tool/result', {
    turn: 1, step: 1,
    message: {
      id: 'r1', role: 'tool', source: { kind: 'tool', callId: 'call-2' }, toolCallId: 'call-2',
      content: [{ type: 'image', attachment: ref('sha256:f1') }],
    },
  }, { surfaceOp: 'append' })
  const state = createEgressState()
  egressLiveToolImages(session, state) // seen
  state.requestedSinceSeen = true
  egressLiveToolImages(session, state) // cleared

  // Every event the plugin produced is a standard vocabulary member.
  const emittedTypes = new Set(session.log.map((e) => e.type))
  assert.deepEqual([...emittedTypes].sort(), ['tool/result', 'user/message'])
  // A plugin-less reader folds the same log: messages derivable, thumbnails
  // intact, and the replace-shadowed original leaves the replacement current.
  const derived = session.deriveMessages()
  assert.equal(derived.length, 3, 'user message + archive row + replacement tool result (original shadowed)')
  assert.equal(derived[0].content.find(/** @param {any} b */ (b) => b.type === 'image').offloaded, true)
  assert.equal(derived[2].content.find(/** @param {any} b */ (b) => b.type === 'image').offloaded, true, 'replacement carries the persisted mark')
})
