/**
 * dsh-mm-resilience host half.
 *
 * Pure-prevention image governance: every pasted image is archived in place
 * (`offloaded: true`, bubble renders exactly like native DSH) with its
 * parse-once description carried by a separate context-injection message
 * (official collapsed row); image bytes are never re-serialized by any
 * later request; re-view happens on explicit demand through the
 * `mm_view_image` tool, whose pixels ride exactly the one request derived
 * next and are egressed by the following pre-step. The per-route pixel
 * budget is taken over on start (absent rows filled) and handed back to the
 * official default on disable (rows still carrying our value are unset). The describe route is
 * ALWAYS the session's current model selection (a non-multimodal model means
 * parsing is unavailable — the honest behavior); the bundle's Plugins-page
 * enable switch is the plugin's only on/off (off unmounts everything and
 * official behavior resumes).
 *
 * @module dsh-mm-resilience
 */
import { Config, materializeConfig } from './config.js'
import { archiveContextMessage, collectLiveImageRefs, rewriteMessage } from './blocks.js'
import { createDescriber } from './describe.js'
import { createEgressState, egressLiveToolImages } from './egress.js'
import { registerViewImageTool } from './tool.js'
import { reconcileTakeover, revertHandover } from './handover.js'

export { Config }

/** Plugin identity on the Cordis function-form plugin contract (§1 named set: name/inject/Config/apply). */
export const name = 'dsh-mm-resilience'

/** Services used at runtime; registrations are scoped effects of `apply`.
 * `agents` backs the 0.3-line load-time full pass over existing Agents (the
 * service exists on the 0.2 line too: dsh-v0.2.2-rc.5
 * packages/core/agent/src/index.ts:260). */
export const inject = ['llm', 'tools', 'agents']

/** The pre-step event payload surface the archive listener reads. */
/**
 * @typedef {object} PreStepPayload
 * @property {{ session?: object | null }} [agent]
 * @property {{ provider?: unknown, model?: unknown }} [modelSelection]
 * @property {AbortSignal} [signal]
 */

/** The pre-step waterfall decision surface the listener returns/forwards. */
/**
 * @typedef {object} PreStepDecision
 * @property {string} [kind]
 * @property {import('./blocks.js').SurfaceMessage[]} [messages]
 */

/**
 * @param {import('./tool.js').HostContext} ctx
 * @param {{ [key: string]: unknown }} rawConfig - volatile handles or plain values, read live.
 */
export function apply(ctx, rawConfig) {
  /** Live snapshot per event (volatile fields are `{ get() }` handles whose
   * committed values change in place; materializeConfig is pure and cheap). */
  const liveConfig = () => materializeConfig(rawConfig)
  const describer = createDescriber({ llm: ctx.llm, configRef: liveConfig })
  /** Per-session egress fence (WeakMap: state dies with the session). */
  const egressStates = new WeakMap()
  /**
   * State for one session; a session-less pre-step (agent absent) gets a
   * throwaway state — there is no surface to fence.
   * @param {object | null | undefined} session
   * @returns {import('./egress.js').EgressState}
   */
  const egressStateOf = (session) => {
    if (session === null || session === undefined) return createEgressState()
    let state = egressStates.get(session)
    if (state === undefined) {
      state = createEgressState()
      egressStates.set(session, state)
    }
    return state
  }

  // Dual-line when-gated registration: 0.3 mounts a per-Agent registry via
  // ctx.tools.include() (four hook points, see tool.js); 0.2 falls back to
  // the dual-parameter register. The execute-time route gate stays as the
  // second barrier either way.
  registerViewImageTool(ctx, { llm: ctx.llm, describer })

  // Symmetric takeover/handover of the official per-route pixel budget: on
  // start (and re-enable), fill budget rows absent from the profile with the
  // effective budget; on disable (fiber destroy), unset rows still carrying
  // our value so the official default takes over again. Divergent manual
  // rows are never touched; both paths are warn-only (see handover.js).
  const settings = () => (typeof ctx.get === 'function'
    // The settings service is asserted here: the host serves it on every
    // profile this plugin can activate under.
    ? /** @type {import('./handover.js').SettingsService | undefined} */ (ctx.get('settings'))
    : undefined)
  const effectivePixels = () => liveConfig().maxImagePixels
  void reconcileTakeover(settings(), effectivePixels())
  ctx.effect(() => () => { void revertHandover(settings(), effectivePixels()) }, 'mm-resilience: pixel-budget handover')

  ctx.on('agent/pre-step', /**
    * @param {PreStepPayload} payload
    * @param {() => Promise<PreStepDecision>} next
    */
  async (payload, next) => {
    // Egress first, fenced on rode-once (see egress.js); warn-only.
    try {
      egressLiveToolImages(payload?.agent?.session, egressStateOf(payload?.agent?.session))
    } catch (error) {
      console.warn(`[mm-resilience] egress pass skipped: ${error instanceof Error ? error.message : error}`)
    }

    const decision = await next()
    // A request will be derived from the post-pass surface only on `enter`.
    if (payload?.agent?.session !== undefined) {
      egressStateOf(payload.agent.session).requestedSinceSeen = decision?.kind === 'enter'
    }
    if (decision?.kind !== 'enter' || !Array.isArray(decision.messages)) return decision

    const refs = collectLiveImageRefs(decision.messages)
    if (refs.length === 0) return decision

    // The describe route is the claiming step's model selection, period.
    const modelSelection = payload?.modelSelection
    /** @type {{ provider: string, model: string } | null} */
    let route = null
    if (typeof modelSelection?.provider === 'string' && typeof modelSelection?.model === 'string'
      && modelSelection.provider !== '' && modelSelection.model !== '') {
      route = { provider: modelSelection.provider, model: modelSelection.model }
    }
    /** @type {Map<string, import('./describe.js').DescribeEntry>} */
    let descriptions = new Map()
    if (route !== null) {
      try {
        descriptions = await describer.describeImages(refs, route, payload?.signal)
      } catch (error) {
        console.warn(`[mm-resilience] describe pass skipped: ${error instanceof Error ? error.message : error}`)
      }
    }

    const messages = []
    let changed = false
    for (const message of decision.messages) {
      // The loop re-projects runtime-context messages from scratch; rewriting
      // them here would be discarded work on a frozen input.
      if (message?.source?.kind === 'runtime-context') {
        messages.push(message)
        continue
      }
      const rewritten = rewriteMessage(message)
      messages.push(rewritten ?? message)
      if (rewritten !== null) changed = true
    }
    // Descriptions ride as ONE context-injection message (official collapsed
    // row via source kind; never inside the user's bubble). No description
    // succeeded → no row at all.
    const archive = archiveContextMessage(descriptions, refs)
    if (archive !== null) {
      messages.push(archive)
      changed = true
    }
    return changed ? { ...decision, messages } : decision
  })
}
