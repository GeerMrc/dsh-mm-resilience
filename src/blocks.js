/**
 * Pure content-block helpers for the hybrid archive rewrite: a pasted image
 * keeps its block identity and gains `offloaded: true` (the sanctioned
 * "preserved by a message rewrite" origin, ImageBlock docs) — the user's
 * message stays byte-identical to the original apart from that mark, so the
 * transcript bubble renders exactly like native DSH. Descriptions live in a
 * SEPARATE durable message whose source kind classifies it as a context
 * injection row (the official collapsed presentation for backend-injected
 * content), keeping the model-visible archive off the user's bubble.
 *
 * @module dsh-mm-resilience/blocks
 */

/**
 * An image attachment ref as carried by an image block (host contract; the
 * plugin reads the identity/geometry fields, everything else passes through).
 *
 * @typedef {object} ImageAttachmentRef
 * @property {string} attachmentId
 * @property {string} [mediaType]
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [bytes]
 * @property {string} [name]
 */

/**
 * A content block on the session surface: open-world host JSON (index
 * signature absorbs unknown fields); image blocks carry an
 * {@link ImageAttachmentRef} under `attachment`.
 *
 * @typedef {{ [key: string]: unknown }} ContentBlock
 */

/**
 * A message on the session surface: open-world host JSON keyed by
 * id/role/source with a `content` block list.
 *
 * @typedef {{ content?: readonly ContentBlock[], source?: { kind?: string }, [key: string]: unknown }} SurfaceMessage
 */

/**
 * Whether a block is an image whose bytes would still be serialized into a
 * model request (`offloaded: true` blocks project to placeholder text).
 *
 * @param {unknown} block
 * @returns {boolean}
 */
export function isLiveImageBlock(block) {
  const candidate = block !== null && typeof block === 'object' ? /** @type {ContentBlock} */ (block) : null
  return candidate !== null && candidate.type === 'image' && candidate.offloaded !== true
}

/**
 * Rewrite one claimed user message: every live image block becomes
 * `{ ...block, offloaded: true }`; all other blocks and the message identity
 * (id/role/source) are preserved verbatim. No text is added — the transcript
 * stays identical to native DSH.
 *
 * @param {SurfaceMessage} message
 * @returns {SurfaceMessage | null} the rewritten message, or null when nothing changed.
 */
export function rewriteMessage(message) {
  if (!Array.isArray(message?.content)) return null
  let changed = false
  const out = []
  for (const block of message.content) {
    if (isLiveImageBlock(block)) {
      changed = true
      out.push(Object.freeze({ ...block, offloaded: true }))
    } else {
      out.push(block)
    }
  }
  if (!changed) return null
  return Object.freeze({ ...message, content: Object.freeze(out) })
}

/**
 * Collect unique live-image attachment refs from claimed messages, in first
 * appearance order, skipping runtime-context messages (the loop re-projects
 * those, so rewrites to them are discarded).
 *
 * @param {readonly SurfaceMessage[]} messages
 * @returns {ImageAttachmentRef[]} unique live image refs.
 */
export function collectLiveImageRefs(messages) {
  const seen = new Set()
  const refs = []
  for (const message of messages) {
    if (message?.source?.kind === 'runtime-context' || !Array.isArray(message.content)) continue
    for (const block of message.content) {
      if (!isLiveImageBlock(block)) continue
      // A live image block always carries its attachment (checked above).
      const attachment = /** @type {ImageAttachmentRef} */ (block.attachment)
      const id = attachment.attachmentId
      if (seen.has(id)) continue
      seen.add(id)
      refs.push(attachment)
    }
  }
  return refs
}

/**
 * Build the archive context message carrying the successful descriptions:
 * a durable user/message whose source kind (`mm-resilience-image-archive`, form
 * `notice`) classifies it as a context-injection row — the official
 * collapsed presentation — so the descriptions stay model-visible every
 * request without touching the user's bubble. Returns null when nothing was
 * described (failed/text-only describes add NO row at all).
 *
 * @param {Map<string, { text: string, provider: string, model: string }>} descriptions
 * @param {ImageAttachmentRef[]} refs - unique live image attachment refs for this batch.
 * @returns {{ id: string, role: string, content: readonly { type: string, text: string }[], source: { kind: string, form: string } } | null} the frozen context message, or null.
 */
export function archiveContextMessage(descriptions, refs) {
  const lines = []
  for (const ref of refs) {
    const entry = descriptions.get(ref.attachmentId)
    if (entry === undefined) continue
    const identity = ref.name === undefined ? String(ref.attachmentId) : `${ref.name} (${ref.attachmentId})`
    lines.push(`[图片 ${identity} ${ref.width}x${ref.height}] 机器解析（${entry.provider}/${entry.model}，可能不准确；可用 mm_view_image 回看原图）：${entry.text}`)
  }
  if (lines.length === 0) return null
  return Object.freeze({
    id: globalThis.crypto.randomUUID(),
    role: 'user',
    content: Object.freeze([Object.freeze({ type: 'text', text: lines.join('\n') })]),
    source: Object.freeze({ kind: 'mm-resilience-image-archive', form: 'notice' }),
  })
}
