/**
 * The `mm_view_image` re-view tool: the only sanctioned channel through
 * which archived image pixels re-enter a request. Registered conditionally
 * (image-capable routes only) through the dual-line adapter
 * `registerViewImageTool`: DSH 0.3 mounts a per-Agent tool registry into
 * `ctx.tools.include()` and adds/removes the tool per Agent at four hook
 * points (agent/created, model-selection/request-header/preset session
 * events, load-time full pass over `ctx.agents.list()`), while DSH 0.2
 * keeps the dual-parameter `ctx.tools.register(def, { when })`. Either way
 * the tool is gated again at execute time (read_image's strict route
 * check), resolving the attachment ref from the current surface (archived
 * blocks keep their ref), describing on demand through the shared bounded
 * describer, and returning ONE settled result — description text plus the
 * image block. The pixels it attaches are egressed by the next pre-step
 * pass (see egress.js).
 *
 * @module dsh-mm-resilience/tool
 */

const TOOL_NAME = 'mm_view_image'

const DESCRIPTION = [
  '查看当前会话中已粘贴并归档的图片（按 attachmentId，如 sha256:…）。返回归档时的机器描述，并在本次结果中附上原图像素。',
  '与 read_image 的区别：read_image 读取文件系统路径的图片；本工具查看会话历史里用户粘贴过的图片。',
  '当描述不足以回答时、或用户明确要求重新看原图时调用。',
].join('')

const PARAMETERS = {
  type: 'object',
  properties: {
    attachmentId: { type: 'string', description: '归档记录中的图片 attachmentId（sha256:…，见图片解析记录行）' },
  },
  required: ['attachmentId'],
  additionalProperties: false,
}

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    attachmentId: { type: 'string' },
    description: { type: 'string' },
    provider: { type: 'string' },
    model: { type: 'string' },
    mediaType: { type: 'string' },
    width: { type: 'integer' },
    height: { type: 'integer' },
    bytes: { type: 'integer' },
    name: { type: 'string' },
  },
  required: ['attachmentId', 'description', 'provider', 'model', 'mediaType', 'width', 'height', 'bytes'],
  additionalProperties: false,
}

/**
 * Whether a route declares image input; a failing capability lookup is an
 * honest "not capable" (never throws).
 * @param {{ resolveModelInfo: Function }} llm
 * @param {string} provider
 * @param {string} model
 * @param {AbortSignal} [signal]
 * @returns {Promise<boolean>}
 */
async function imageCapable(llm, provider, model, signal) {
  try {
    const info = await llm.resolveModelInfo(provider, model, signal)
    return Array.isArray(info?.inputModalities) && info.inputModalities.includes('image')
  } catch (error) {
    // A failing capability lookup (`error`) is an honest "not capable", never a throw.
    return false
  }
}

/**
 * Registry whose tool each Agent sees only after it was added for that
 * Agent. Mirrors upstream `AgentToolRegistry`
 * (dsh-v0.3.0-rc.1 `packages/core/tools/src/agent-tools.ts`, absent from
 * the 0.2 line, hence re-implemented here instead of imported): included
 * once into `ctx.tools` in the provider's scope, so Agents inherit their
 * added tools and restrictions still apply; the unscoped view lists every
 * registered tool, so catalogs and conflict checks see it before any Agent
 * does. Not importable from `@deepseek-ai/dsh-tools` because the 0.2 line
 * lacks the export (an ESM link error there) and declaration-side widening
 * belongs to the declaration task; the include contract only reads
 * `get(name, scope)` / `getAll(scope)` (dsh-v0.3.0-rc.1
 * `packages/core/tools/src/index.ts` ToolLayer.candidates/names).
 */
class AgentScopedToolRegistry {
  #entries = new Map()
  #added = new WeakMap()

  /**
   * Register a tool for the unscoped view (catalogs, restrictions, include
   * conflict checks); per-Agent visibility still requires `set`.
   * @param {object} tool - ToolDefinition.
   * @returns {() => void} disposer that unregisters the tool.
   */
  register(tool) {
    this.#entries.set(tool.name, tool)
    return () => { this.#entries.delete(tool.name) }
  }

  /**
   * Replace the tools one Agent sees. Other Agents keep their own sets;
   * a garbage-collected Agent drops its set.
   * @param {object} agent - exact Agent whose set changes.
   * @param {readonly string[]} names - registered tool names to show; an
   * empty list hides every tool.
   * @throws {Error} when a name is not registered here.
   */
  set(agent, names) {
    const unknown = names.filter((name) => !this.#entries.has(name))
    if (unknown.length > 0) {
      throw new Error(`cannot add unregistered tool${unknown.length > 1 ? 's' : ''} ${unknown.map((name) => `"${name}"`).join(', ')} to an Agent`)
    }
    this.#added.set(agent, new Set(names))
  }

  /**
   * One tool as a scope resolves it; agents without an added set see
   * nothing, the unscoped view sees every registered tool.
   * @param {string} name
   * @param {object} [scope] - viewing Agent; omitted for the unscoped view.
   * @returns {object | undefined}
   */
  get(name, scope) {
    if (scope !== undefined && this.#added.get(scope)?.has(name) !== true) return undefined
    return this.#entries.get(name)
  }

  /**
   * All tools a scope resolves; agents without an added set see nothing.
   * @param {object} [scope] - viewing Agent; omitted for the unscoped view.
   * @returns {object[]}
   */
  getAll(scope) {
    const all = [...this.#entries.values()]
    if (scope === undefined) return all
    const names = this.#added.get(scope)
    return names === undefined ? [] : all.filter((tool) => names.has(tool.name))
  }
}

/**
 * An Agent's current model selection as a route pair, or null when the
 * Agent exposes no resolvable route (then the tool stays hidden).
 * @param {object} agent
 * @returns {{ provider: string, model: string } | null}
 */
function routeOf(agent) {
  if (typeof agent?.model?.current !== 'function') return null
  const selection = agent.model.current()
  const { provider, model } = selection ?? {}
  if (typeof provider !== 'string' || provider === '' || typeof model !== 'string' || model === '') return null
  return { provider, model }
}

/**
 * @param {{ provider: string, model: string } | null} a
 * @param {{ provider: string, model: string } | null} b
 * @returns {boolean}
 */
function sameRoute(a, b) {
  if (a === null || b === null) return a === b
  return a.provider === b.provider && a.model === b.model
}

/**
 * @param {object} deps
 * @param {{ resolveModelInfo: Function }} deps.llm
 * @param {{ describeImages(refs: object[], route: {provider: string, model: string} | null, signal?: AbortSignal): Promise<Map> }} deps.describer
 * @returns {object} ToolDefinition plus a `whenHandler` used as the 0.2-line
 * register `when` condition.
 */
export function createViewImageTool({ llm, describer }) {
  function resolveSurfaceRef(session, attachmentId) {
    const messages = typeof session?.deriveMessages === 'function' ? session.deriveMessages() : []
    for (const message of messages) {
      if (!Array.isArray(message?.content)) continue
      for (const block of message.content) {
        if (block?.type === 'image' && block.attachment?.attachmentId === attachmentId) return block.attachment
      }
    }
    return null
  }

  async function execute(args, exec) {
    const attachmentId = args?.attachmentId
    if (typeof attachmentId !== 'string' || attachmentId === '') {
      throw new Error('mm_view_image: attachmentId is required')
    }
    // Execute-time strict route gate (read_image's assertImageCapableRoute shape).
    const routed = exec.agent?.session?.requestHeader()?.config
    const provider = routed?.provider ?? exec.agent?.options?.provider
    const model = routed?.model ?? exec.agent?.options?.model
    if (typeof provider !== 'string' || provider === '' || typeof model !== 'string' || model === '') {
      throw new Error(`mm_view_image: the current model route could not be resolved for "${attachmentId}"`)
    }
    if (!(await imageCapable(llm, provider, model, exec.signal))) {
      throw new Error(`mm_view_image: model "${model}" does not declare image input; switch to an image-capable model to view "${attachmentId}"`)
    }

    const found = resolveSurfaceRef(exec.agent?.session, attachmentId)
    if (found === null) {
      throw new Error(`mm_view_image: no archived image with attachmentId "${attachmentId}" on the session surface`)
    }

    let description = ''
    let describeRoute = { provider: '', model: '' }
    try {
      const described = await describer.describeImages([found], { provider, model }, exec.signal)
      const entry = described.get(attachmentId)
      if (entry !== undefined) {
        description = entry.text
        describeRoute = { provider: entry.provider, model: entry.model }
      }
    } catch (error) {
      // `error` is swallowed on purpose: describe is best-effort here — the
      // pixels still attach below, so the view works without a description.
    }

    return {
      attachmentId,
      description,
      provider: describeRoute.provider,
      model: describeRoute.model,
      mediaType: found.mediaType,
      width: found.width,
      height: found.height,
      bytes: found.bytes,
      ...found.name === undefined ? {} : { name: found.name },
    }
  }

  return {
    name: TOOL_NAME,
    description: DESCRIPTION,
    parameters: PARAMETERS,
    timeoutMs: 30_000,
    isConcurrencySafe: () => true,
    output: {
      schema: OUTPUT_SCHEMA,
      render(args, value) {
        const identity = value.name === undefined ? value.attachmentId : `${value.name} (${value.attachmentId})`
        const text = value.description === ''
          ? `[mm_view_image ${identity}] 机器描述不可用（解析失败或超时）；本次直接附原图。`
          : `[mm_view_image ${identity}] 归档描述（${value.provider}/${value.model}，可能不准确）：${value.description}`
        const attachment = {
          attachmentId: value.attachmentId,
          mediaType: value.mediaType,
          bytes: value.bytes,
          width: value.width,
          height: value.height,
          ...value.name === undefined ? {} : { name: value.name },
        }
        return [
          { type: 'text', text },
          { type: 'image', attachment },
        ]
      },
    },
    execute,
    /** 0.2-line register(def, { when }) condition — image-capable routes only. */
    whenHandler: async ({ modelSelection, signal }) => {
      const provider = modelSelection?.provider
      const model = modelSelection?.model
      if (typeof provider !== 'string' || typeof model !== 'string') return false
      return imageCapable(llm, provider, model, signal)
    },
  }
}

/**
 * Register `mm_view_image` on both DSH lines with equivalent when-gating.
 *
 * 0.3 line (`ctx.tools.include` exists — `register(tool)` there takes one
 * argument and silently drops `{ when }`, the P1 breakage): the tool is
 * registered into an `AgentScopedToolRegistry` included into `ctx.tools`,
 * then added per Agent at the four hook points the official migration
 * prescribes (upgrade-guide v0.2.3-alpha.2 "tool-registry-roots", step 3;
 * reference implementation dsh-v0.3.0-rc.1
 * `packages/web/tool-web/src/readiness.ts`): on `agent/created` (awaited,
 * so creation sees the first answer), on `session/event` for
 * `model/selection` / `request/header` / `agent-preset/selected`, and at
 * load for every `ctx.agents.list()` Agent. A step that starts while a
 * check runs uses the previous answer; a newer check for the same Agent
 * discards an older one's answer; an answer that settles after unload is
 * dropped.
 *
 * 0.2 line (no `include` on `ctx.tools` — dsh-v0.2.2-rc.5
 * `packages/core/tools/src/index.ts` `register(definition, options)` keeps
 * the step-time `when` activation): falls back to the unchanged
 * dual-parameter register.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context.
 * @param {object} deps
 * @param {{ resolveModelInfo: Function }} deps.llm
 * @param {{ describeImages(refs: object[], route: {provider: string, model: string} | null, signal?: AbortSignal): Promise<Map> }} deps.describer
 * @returns {AgentScopedToolRegistry | undefined} the per-Agent registry on
 * the 0.3 line (`registry.get(name, agent)` reports whether that Agent
 * currently has the tool); undefined on the 0.2 fallback.
 */
export function registerViewImageTool(ctx, { llm, describer }) {
  const { whenHandler, ...toolDefinition } = createViewImageTool({ llm, describer })

  if (typeof ctx.tools?.include !== 'function') {
    // 0.2 line: dual-parameter register whose `when` condition gates per
    // step (dsh-v0.2.2-rc.5 packages/core/tools/src/index.ts, register()).
    ctx.tools.register(toolDefinition, { when: whenHandler })
    return undefined
  }

  const registry = new AgentScopedToolRegistry()
  ctx.effect(() => registry.register(toolDefinition), 'mm-resilience: view-image registry')
  ctx.tools.include(registry)

  let closed = false
  ctx.effect(() => () => { closed = true }, 'mm-resilience: view-image agent checks')
  /** Latest check per Agent, keyed by identity so a newer check supersedes it. */
  const checks = new WeakMap()

  const check = async (agent) => {
    const route = routeOf(agent)
    const latest = { route }
    checks.set(agent, latest)
    const capable = route !== null && await imageCapable(llm, route.provider, route.model)
    if (!closed && checks.get(agent) === latest) registry.set(agent, capable ? [toolDefinition.name] : [])
  }
  const checkInBackground = (agent) => {
    void check(agent)
  }

  ctx.on('agent/created', async ({ agent }) => { await check(agent) })
  ctx.on('session/event', (session, event) => {
    if (event?.type !== 'model/selection' && event?.type !== 'request/header' && event?.type !== 'agent-preset/selected') return
    const agent = ctx.agents?.get(session?.id)
    if (agent === undefined) return
    // A recorded selection or request changes the route only when it names
    // another provider/model pair; a preset selection always re-checks.
    if (event.type !== 'agent-preset/selected' && sameRoute(checks.get(agent)?.route ?? null, routeOf(agent))) return
    checkInBackground(agent)
  })
  for (const agent of ctx.agents?.list() ?? []) checkInBackground(agent)
  return registry
}
