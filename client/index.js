/* dsh-mm-resilience browser half — PREBUILT FACTORY FILE.
 *
 * Served by ClientModuleRegistry as a classic script (no transform): the only
 * top-level side effect is the window.__ModuleLoader__.load registration, per
 * the dsh-subagent-plus exemplar that runs on the installed 0.2.2-rc.3.
 *
 * The Plugins-page card mirrors the OFFICIAL 「子智能体」 card exactly
 * (SubagentCard.tsx pattern): flat single region, the official SettingsForm
 * save bar, SettingsValueField fields (已覆盖 badge suppressed; own
 * 恢复-default control at the field head's top-right), per-field label
 * inline Tooltip ⓘ, and a
 * SettingsFormModel over ctx.configForms.get('mm-resilience'), hoisted to
 * apply() with plugin-lifetime disposal (StrictMode-safe). No hand-drawn
 * control chrome remains. Schema defaults ARE the official takeover values,
 * so each field's official 恢复默认 restores the DSH default; resetting the
 * pixel budget also unsets the fanned-out provider overrides.
 *
 * Registered UNCONDITIONALLY on 'plugins.bundle.config' (keyed by package
 * name — the configured-ledger gate) so the card is always visible on the
 * plugin page and shows the official unavailable state otherwise. The
 * bundle's Plugins-page enable switch is the plugin's only on/off.
 */
/// <reference path="./host-globals.d.ts" />
window.__ModuleLoader__.load({
  id: 'dsh-mm-resilience',
  factory: (require) => {
    /** @type {{ exports: Record<string, unknown> }} */
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    // The host loader supplies react and the primitives barrel through the
    // classic-script require seam; that seam is runtime-tested (client.test.js
    // fakes, repro-form-model.test.js real compiled model), so both
    // destructures stay `any` instead of pulling node_modules type faces that
    // this prebuilt file never imports statically.
    const { createElement, useEffect, useState, useSyncExternalStore } = /** @type {any} */ (require('react'))
    const {
      SettingsForm, SettingsValueField, SettingsFormModel, settingsNumberField,
      Tooltip, IconInfoOutlineRegular,
    } = /** @type {any} */ (require('@deepseek-ai/dsh-client-ui-primitives'))

    const NS = 'mm-resilience'
    const BUNDLE_KEY = 'dsh-mm-resilience'
    const LLM_NS = 'llm-pi-ai'
    const PIXEL_MIN = 262144
    const PIXEL_MAX = 4194304

    /** A config-form mutate op over a provider route row. */
    /**
     * @typedef {object} MutateOp
     * @property {string} op
     * @property {string[]} path
     * @property {number} [value]
     */

    /** One config-form snapshot as the client half reads it (open-world beyond). */
    /**
     * @typedef {object} FormSnapshot
     * @property {string} status
     * @property {unknown} [revision]
     * @property {boolean} [writable]
     * @property {{ [key: string]: unknown }} [value]
     * @property {{ [key: string]: unknown }} [user]
     * @property {{ [key: string]: unknown }} [base]
     */

    /** A config-form scope as the client half consumes it. */
    /**
     * @typedef {object} ConfigForm
     * @property {() => FormSnapshot} getSnapshot
     * @property {(listener: () => void) => () => void} [subscribe]
     * @property {(ops: MutateOp[], revision: unknown) => Promise<boolean>} mutate
     */

    /** The fan-out outcome surface (ok carries the route count). */
    /**
     * @typedef {{ ok: true, count: number } | { ok: false, reason: 'unavailable' | 'no-providers' | 'conflict' | 'failed' }} FanoutResult
     */

    /** A plugin bundle row as listBundles returns it. */
    /**
     * @typedef {object} BundleLike
     * @property {string} [name]
     * @property {boolean} [enabled]
     */

    /** The web client context surface apply() consumes (open-world beyond). */
    /**
     * @typedef {object} ClientHostContext
     * @property {{ bind(ns: string): (key: string) => string, register(ns: string, dict: object): unknown }} locale
     * @property {{ get(ns: string): ConfigForm | undefined }} configForms
     * @property {{ $on(event: string, listener: () => void): unknown, pluginManager: { listBundles(...args: unknown[]): Promise<BundleLike[]> } }} remote
     * @property {{ inject(name: string, register: () => unknown): unknown, register(options: { name: string, key: string, locale?: string }, render: (slotProps?: { view?: string }) => unknown): unknown }} slots
     * @property {(setup: () => unknown, label?: string) => unknown} effect
     */

    const zh = {
      formUnavailable: '设置暂不可用', formReadOnly: '只读', formSaveFailed: '保存失败',
      save: '保存', saving: '保存中…',
      pixelsLabel: '图片像素上限（宽×高总像素）',
      pixelsTip: '值为宽×高总像素面积；超限自动等比压缩（宽高同比例，如 2560×1440→约1365×768）；上限 2048×2048（入会归一化封顶，更大无效）。',
      pixelsHint: '常用：512×512=262144｜1024×1024=1048576｜2048×2048=4194304（默认）',
      countLabel: '每条消息解析上限（张）',
      countTip: '下调可降低多图贴入的解析耗时与成本；归档图可随时用 mm_view_image 回看原图。',
      countHint: '前 N 张生成描述，其余仅归档；默认 20=官方上限',
      concurrencyLabel: '多图解析并行数',
      concurrencyTip: '解析随会话当前所选模型（非多模态则归档不带描述，属预期行为）；并发仅影响贴图时的解析速度，不影响模型执行。',
      concurrencyHint: '多图同时解析的并发数（1–8，默认 4）；解析完成后主请求才发出',
      reset: '恢复默认', invalid: '无效值',
      savedNote: '已保存',
      saveDiag: '保存未落库（诊断信息）',
      fanoutApplied: '像素上限已应用到 {n} 条 pi-ai 路由',
      fanoutNoProviders: '未发现 pi-ai 路由，跳过应用',
      fanoutUnavailable: 'llm-pi-ai 命名空间不可用，跳过应用',
      fanoutConflict: '路由写入版本冲突（可能有并发编辑），请再次保存重试',
      fanoutFailed: '路由写入失败（网络/传输错误），请重试',
      summary: '每张图片首次入会解析归档一次，此后请求零图片字节；原图可按需回看。',
    }
    const en = {
      formUnavailable: 'Settings unavailable', formReadOnly: 'Read-only', formSaveFailed: 'Save failed',
      save: 'Save', saving: 'Saving…',
      pixelsLabel: 'Image pixel budget (width×height total)',
      pixelsTip: 'A width×height total-pixel area; oversized images auto-downscale proportionally (both sides, e.g. 2560×1440→~1365×768); ceiling 2048×2048 (intake normalization cap; larger has no effect).',
      pixelsHint: 'Common: 512×512=262144 | 1024×1024=1048576 | 2048×2048=4194304 (default)',
      countLabel: 'Per-message describe cap (images)',
      countTip: 'Lower it to cut multi-image parse time and cost; archived images stay re-viewable via mm_view_image.',
      countHint: 'First N images get descriptions, the rest archive; default 20 = official cap',
      concurrencyLabel: 'Multi-image parse concurrency',
      concurrencyTip: 'Parsing follows the session\u2019s selected model (non-multimodal archives without description, by design); concurrency only affects paste-time parse speed, never model execution.',
      concurrencyHint: 'Concurrent parses for a multi-image paste (1–8, default 4); the main request waits until parsing finishes',
      reset: 'Restore default', invalid: 'Invalid',
      savedNote: 'Saved',
      saveDiag: 'Save did not land (diagnostics)',
      fanoutApplied: 'Pixel budget applied to {n} pi-ai route(s)',
      fanoutNoProviders: 'No pi-ai routes found; application skipped',
      fanoutUnavailable: 'llm-pi-ai namespace unavailable; application skipped',
      fanoutConflict: 'Route write hit a revision conflict (concurrent edits?); save again to retry',
      fanoutFailed: 'Route write failed (network/transport error); please retry',
      summary: 'Every image is parsed and archived once on first entry; later requests carry zero image bytes; originals re-viewable on demand.',
    }

    /* Official-mirrored layout styles only (fields and the save bar bring
     * their own chrome from ui-primitives). */
    const PAGE_CSS = [
      '.mmrr-tip{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;background:transparent;color:var(--dsw-alias-label-secondary);padding:0;margin-left:4px;cursor:help;vertical-align:middle;}',
      '.mmrr-limits{display:grid;grid-template-columns:minmax(min(220px,100%),3fr) minmax(min(240px,100%),2fr);column-gap:16px;row-gap:0;}',
      '.mmrr-cell{min-width:0;position:relative;}',
      '.mmrr-reset{position:absolute;top:12px;right:0;border:none;background:transparent;padding:0;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;}',
      '.mmrr-reset:hover{color:var(--dsw-alias-label-primary);}',
      '.mmrr-cell--wide{grid-column:1 / -1;}',
      '.mmrr-cell input{min-width:0;font-variant-numeric:tabular-nums;}',
      '.mmrr-note{display:block;margin:0;padding-top:8px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary);}',
    ].join('\n')

    /**
     * A numeric field spec that only accepts integers within [min, max]
     * (the official subagent limitField pattern: out-of-range drafts become
     * invalid inline instead of failing at the host schema on save).
     *
     * @param {string} field
     * @param {number} min
     * @param {number} max
     */
    function boundedField(field, min, max) {
      const numeric = settingsNumberField(field)
      return {
        ...numeric,
        /**
         * @param {string} text
         */
        parse: (text) => {
          const write = numeric.parse(text)
          if (write === undefined || write.kind !== 'set') return write
          const value = write.value
          return Number.isSafeInteger(value) && value >= min && value <= max ? write : undefined
        },
      }
    }

    /**
     * Write (set or unset) the pixel budget into every current llm-pi-ai
     * provider route: providers-keys-only, one atomic mutate, revision-fenced
     * with a single re-read retry on conflict. `budget === null` restores the
     * official default by UNSETTING the per-route override.
     *
     * @param {{ configForms: { get(ns: string): ConfigForm | undefined } }} ctx
     * @param {number | null} budget
     * @returns {Promise<FanoutResult>}
     */
    async function fanOutPixelBudget(ctx, budget) {
      const form = ctx.configForms.get(LLM_NS)
      if (form === undefined) return { ok: false, reason: 'unavailable' }
      /**
       * @returns {Promise<FanoutResult>}
       */
      const attempt = async () => {
        const snapshot = form.getSnapshot()
        if (snapshot.status !== 'ready') return { ok: false, reason: 'unavailable' }
        // Snapshot value is open-world JSON; the fan-out reads the providers map.
        const providers = /** @type {{ [route: string]: { requestImagePixelBudget?: number } | null } | null | undefined} */ (snapshot.value?.providers)
        if (providers === undefined || providers === null || typeof providers !== 'object') {
          return { ok: false, reason: 'no-providers' }
        }
        const routes = Object.keys(providers)
        if (routes.length === 0) return { ok: false, reason: 'no-providers' }
        const ops = routes.map((route) => (budget === null
          ? { op: 'unset', path: ['providers', route, 'requestImagePixelBudget'] }
          : { op: 'set', path: ['providers', route, 'requestImagePixelBudget'], value: budget }))
        let accepted
        try {
          accepted = await form.mutate(ops, snapshot.revision)
        } catch (error) {
          // A rejected mutate (`error`) collapses to the generic 'failed'
          // outcome; only ok/reason reach the caller.
          return { ok: false, reason: 'failed' }
        }
        return accepted ? { ok: true, count: routes.length } : { ok: false, reason: 'conflict' }
      }
      const first = await attempt()
      if (first.ok || first.reason !== 'conflict') return first
      return attempt()
    }

    /** Official-default values per UI field key (the takeover baseline). */
    const FIELD_DEFAULTS = { pixels: 4_194_304, count: 20, concurrency: 4 }
    /** UI field key → schema field key (committed values are schema-keyed). */
    const SCHEMA_KEY = { pixels: 'maxImagePixels', count: 'maxDescribedPerMessage', concurrency: 'describeConcurrency' }
    /** UI field keys in grid order. */
    /**
     * @type {('pixels' | 'count' | 'concurrency')[]}
     */
    const UI_KEYS = ['pixels', 'count', 'concurrency']

    /**
     * Field label as a node: the label text with a hover ⓘ Tooltip beside
     * it, rendered inline inside the official field's own label row (the
     * official component renders `{props.label}` verbatim).
     *
     * @param {string} text
     * @param {string} tip
     */
    function labelWithTip(text, tip) {
      return createElement('span', null, text,
        createElement(Tooltip, { label: tip, side: 'bottom', delayMs: 300, maxWidth: 300, portal: true },
          createElement('span', { className: 'mmrr-tip', 'aria-label': tip, role: 'note' },
            createElement(IconInfoOutlineRegular, { size: 12 }))))
    }

    /**
     * User-directed semantics: the official 已覆盖 badge is suppressed
     * entirely (misleading); our 恢复默认 control shows exactly when the
     * effective value — the valid staged draft if editing, else the
     * committed value — differs from the official default, so editing back
     * to the default hides it immediately. A save that lands shows 已保存
     * in the status line instead of any badge.
     *
     * @param {'pixels' | 'count' | 'concurrency'} key
     * @param {{ invalid?: boolean, text?: string }} state - the field's live UI state.
     * @param {unknown} committed - the field's committed schema value (open-world read).
     * @returns {boolean}
     */
    function differsFromDefault(key, state, committed) {
      const staged = state.invalid ? undefined : Number(state.text)
      const effective = staged !== undefined && Number.isFinite(staged) ? staged : committed
      return effective !== undefined && effective !== FIELD_DEFAULTS[key]
    }

    /**
     * @param {(key: string) => string} t
     * @param {FanoutResult} applied
     * @returns {string}
     */
    function fanoutNote(t, applied) {
      if (applied.ok) return t('fanoutApplied').replace('{n}', String(applied.count))
      if (applied.reason === 'no-providers') return t('fanoutNoProviders')
      if (applied.reason === 'unavailable') return t('fanoutUnavailable')
      if (applied.reason === 'failed') return t('fanoutFailed')
      return t('fanoutConflict')
    }

    /**
     * @param {object} props
     * @param {ClientHostContext} props.ctx
     * @param {(key: string) => string} props.t
     * @param {{ model: any, store: any, scope: ConfigForm, dispose: () => void }} props.controller - one per plugin lifetime (see createCardController).
     */
    function Card(props) {
      // The controller is created ONCE in apply() and lives with the plugin
      // (official web-search/subagent card pattern). A component-lifecycle
      // dispose broke under React StrictMode's mount→unmount→remount replay:
      // the model was disposed and never recreated (useState does not
      // re-run), so edits never re-rendered and the official save stayed
      // disabled forever.
      const { ctx, t, controller } = props
      const { model, store, scope } = controller
      useEffect(() => {
        const snapshot = scope.getSnapshot()
        console.info('[mm-resilience] settings ns snapshot:', JSON.stringify({ status: snapshot.status, writable: snapshot.writable, revision: snapshot.revision }))
      }, [scope])
      const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const [note, setNote] = useState('')
      // Pixel staging drives the save-time fan-out: 'set' writes the value to
      // every pi-ai route; 'clear' (恢复默认) unsets the per-route overrides.
      const [pixelStaged, setPixelStaged] = useState(null)
      const actions = model.actions()
      const { shell } = state
      const disabled = !shell.writable || shell.saving
      const committed = scope.getSnapshot().value ?? {}

      /**
       * @param {'pixels' | 'count' | 'concurrency'} key
       * @param {string} labelKey
       * @param {string} hintKey
       */
      const fieldProps = (key, labelKey, hintKey) => ({
        id: `mmrr-${key}`,
        label: labelWithTip(t(labelKey), t(`${key}Tip`)),
        hint: t(hintKey),
        numeric: true,
        ...state[key],
        overridden: false,
        overriddenLabel: '',
        resetLabel: t('reset'),
        invalidLabel: t('invalid'),
        disabled,
      })

      /**
       * @param {'pixels' | 'count' | 'concurrency'} key
       */
      const differs = (key) => differsFromDefault(key, state[key], committed[SCHEMA_KEY[key]])
      /**
       * @param {'pixels' | 'count' | 'concurrency'} key
       */
      const stageReset = (key) => {
        if (key === 'pixels') setPixelStaged('clear')
        actions.resetField(SCHEMA_KEY[key])
      }

      const onSave = async () => {
        const staged = pixelStaged
        const stagedText = state.pixels.text
        setNote('')
        await model.save()
        const after = model.shell()
        if (after.failed) {
          // Honest production telemetry: the save refused to land — surface
          // the namespace snapshot essentials so one desktop round-trip pins
          // the failing hop (all offline layers are proven correct).
          const snapshot = scope.getSnapshot()
          console.warn('[mm-resilience] save did not land:', JSON.stringify({ failed: after.failed, dirty: after.dirty, ns: { status: snapshot.status, writable: snapshot.writable, revision: snapshot.revision } }))
          setNote(`${t('saveDiag')}: status=${snapshot.status} writable=${snapshot.writable} revision=${snapshot.revision}`)
          return
        }
        setPixelStaged(null)
        if (staged === null) {
          setNote(t('savedNote'))
          return
        }
        const applied = await fanOutPixelBudget(ctx, staged === 'clear' ? null : Number(stagedText))
        setNote(fanoutNote(t, applied))
      }

      return createElement('div', null,
        createElement(SettingsForm, {
          labels: {
            unavailable: t('formUnavailable'),
            readOnly: t('formReadOnly'),
            saveFailed: t('formSaveFailed'),
            save: t('save'),
            saving: t('saving'),
          },
          state: shell,
          onSave,
          onDiscard: actions.discard,
        },
          // One merged user-settings region: three fields, no section
          // headings (the page already draws the plugin title/description).
          createElement('div', { className: 'mmrr-limits' },
            ...UI_KEYS.map((key) => createElement('div', {
              className: key === 'concurrency' ? 'mmrr-cell mmrr-cell--wide' : 'mmrr-cell',
              key: `cell-${key}`,
            },
              createElement(SettingsValueField, {
                ...fieldProps(key, `${key}Label`, `${key}Hint`),
                /**
                 * @param {string} text
                 */
                onEdit: (text) => {
                  if (key === 'pixels') setPixelStaged('set')
                  actions.edit(SCHEMA_KEY[key], text)
                },
                onReset: () => stageReset(key),
              }),
              differs(key) ? createElement('button', {
                type: 'button', className: 'mmrr-reset', onClick: () => stageReset(key),
              }, t('reset')) : null)))),
        shell.available && note ? createElement('span', { className: 'mmrr-note', role: 'status' }, note) : null)
    }

    const inject = ['slots', 'locale', 'remote', 'configForms']

    /**
     * listBundles across gateway generations. The 0.3 line declares one
     * parameter (`@Remote listBundles(options?: ListBundlesOptions)` —
     * dsh-v0.3.0-rc.1 packages/boot/plugin-manager/src/index.ts:526; its own
     * client calls `listBundles({})`), while the 0.2 line declares none
     * (`@Remote listBundles(): Promise<BundleInfo[]>` — dsh-v0.2.2-rc.5
     * packages/boot/plugin-manager/src/index.ts:500, empty `parameters` in its
     * api-catalog). Both gateways validate arity synchronously in
     * prepareInvocation (packages/api/gateway/src/client/index.ts) by throwing
     * a plain Error `client api: pluginManager/listBundles expected N
     * argument(s), got M` (NOT a TypeError) before any wire traffic, so that
     * message is the exact generation signal: try the 0.3 form first, fall
     * back to the 0.2 form only on it, and let every other failure reach the
     * caller's existing warn-only catch unchanged.
     *
     * @param {{ listBundles(...args: unknown[]): Promise<BundleLike[]> }} pluginManager - rest form: the arity differs per gateway generation.
     * @returns {Promise<BundleLike[]>}
     */
    async function listBundlesCompat(pluginManager) {
      try {
        return await pluginManager.listBundles({})
      } catch (error) {
        if (error instanceof Error && /expected \d+ argument/i.test(error.message)) {
          return await pluginManager.listBundles()
        }
        throw error
      }
    }

    /**
     * Desktop-effective disable handover: on a no-HMR host the bundle switch
     * does NOT unload fibers, so the host-side dispose hook never fires
     * there — but the Web client stays alive until restart, and the Host
     * forwards `plugin-manager/changed` after every profile change. On each
     * event: if our bundle is no longer enabled, hand the pixel budget back
     * (guarded unset — only rows still equal to the plugin's committed
     * effective value; divergent manual rows survive). Idempotent with the
     * host-side hook (the second pass finds no matching rows).
     *
     * @param {ClientHostContext} ctx
     */
    function watchDisableHandover(ctx) {
      return ctx.remote.$on('plugin-manager/changed', () => {
        void (async () => {
          try {
            const bundles = await listBundlesCompat(ctx.remote.pluginManager)
            const own = Array.isArray(bundles) ? bundles.find((bundle) => bundle?.name === BUNDLE_KEY) : undefined
            if (own !== undefined && own.enabled === true) return
            // Both namespaces are always served while this watch is live
            // (our own by the configured ledger, llm-pi-ai by the host).
            const ownForm = /** @type {ConfigForm} */ (ctx.configForms.get(NS))
            const llmForm = /** @type {ConfigForm} */ (ctx.configForms.get(LLM_NS))
            const effective = ownForm.getSnapshot().value?.maxImagePixels
            if (typeof effective !== 'number' || !Number.isFinite(effective)) return
            const snapshot = llmForm.getSnapshot()
            // Snapshot value is open-world JSON; the handover reads providers layers.
            const providers = /** @type {{ [route: string]: { requestImagePixelBudget?: number } | null } | null | undefined} */ (snapshot.value?.providers)
            if (providers === undefined || providers === null || typeof providers !== 'object') return
            const userProviders = /** @type {{ [route: string]: { requestImagePixelBudget?: number } | null } | undefined} */ (snapshot.user?.providers)
            const baseProviders = /** @type {{ [route: string]: { requestImagePixelBudget?: number } | null } | undefined} */ (snapshot.base?.providers)
            const ops = Object.keys(providers).flatMap((route) => {
              const valueRow = providers[route]?.requestImagePixelBudget
              const userRow = userProviders?.[route]?.requestImagePixelBudget
              const baseRow = baseProviders?.[route]?.requestImagePixelBudget
              const overrideRow = userRow !== undefined
                ? userRow
                : baseRow !== undefined && valueRow !== baseRow ? valueRow : undefined
              return overrideRow === effective
                ? [{ op: 'unset', path: ['providers', route, 'requestImagePixelBudget'] }]
                : []
            })
            if (ops.length > 0) {
              let accepted = await llmForm.mutate(ops, snapshot.revision)
              if (!accepted) {
                // Revision conflict (concurrent edit) — one re-read retry,
                // mirroring fanOutPixelBudget; warn on final failure.
                const retry = llmForm.getSnapshot()
                accepted = await llmForm.mutate(ops, retry.revision)
              }
              if (!accepted) console.warn('[mm-resilience] disable handover: revision conflict, row(s) not cleared')
            }
          } catch (error) {
            console.warn('[mm-resilience] disable handover skipped:', error instanceof Error ? error.message : error)
          }
        })()
      })
    }

    /** One card controller per plugin lifetime (official web-search pattern):
     * the SettingsFormModel is created once, bound once, and disposed only
     * when the plugin fiber goes away — never on component unmount.
     * @param {ConfigForm} form
     * @returns {{ model: any, store: any, scope: ConfigForm, dispose: () => void }}
     */
    function createCardController(form) {
      const model = new SettingsFormModel(form, [
        boundedField('maxImagePixels', PIXEL_MIN, PIXEL_MAX),
        boundedField('maxDescribedPerMessage', 1, 20),
        boundedField('describeConcurrency', 1, 8),
      ])
      const store = model.bind(() => ({
        shell: model.shell(),
        pixels: model.field('maxImagePixels'),
        count: model.field('maxDescribedPerMessage'),
        concurrency: model.field('describeConcurrency'),
      }))
      return { model, store, scope: form, dispose: () => { model.dispose() } }
    }

    /**
     * @param {ClientHostContext} ctx
     */
    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { zh, en }))
      ctx.effect(() => {
        const style = document.createElement('style')
        style.dataset.mmrrPage = ''
        style.textContent = PAGE_CSS
        document.head.append(style)
        return () => { style.remove() }
      })
      // The plugin's own namespace is always served at apply time (configured
      // ledger); the assert documents that guarantee over the optional get().
      const controller = createCardController(/** @type {ConfigForm} */ (ctx.configForms.get(NS)))
      ctx.effect(() => () => { controller.dispose() }, 'mm-resilience: form subscription')
      ctx.effect(() => watchDisableHandover(ctx), 'mm-resilience: disable handover watch')
      // Unconditional: the configured-ledger gate needs this live registration,
      // and the card renders the official unavailable state when unserved.
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: BUNDLE_KEY,
        locale: NS,
      }, /**
        * @param {{ view?: string }} [slotProps]
        */
      (slotProps) => {
        const view = slotProps?.view ?? 'page'
        if (view === 'summary') return createElement('span', null, t('summary'))
        return createElement(Card, { ctx, t, controller })
      }))
    }

    exports.apply = apply
    exports.inject = inject
    exports.fanOutPixelBudget = fanOutPixelBudget
    return module.exports
  },
})
