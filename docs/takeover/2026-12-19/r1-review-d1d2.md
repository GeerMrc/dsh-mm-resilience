# R1 审核报告 — D1（b143ae4）+ D2（a332bc0）

- 审核人：独立审核 Agent（全新上下文，未参与执行）
- 日期：2026-12-19
- 对象：dsh-mm-resilience `fix/host-0.3-adaptation`（基点 `bdd15bd` = main 头）
- 判据正本：task-brief-D1.md / task-brief-D2.md；执行自述：tb-exec-log.md `## D1` / `## D2` 节
- 方法：提交 diff 全文过目 + 上游正本逐行对照（dsh-v0.3.0-rc.1 / dsh-v0.2.2-rc.5）+ 独立复跑测试（含 D1 中间态与变异验证）+ 逐锚点复核
- 环境：nvm node v22.23.2 + 宿主内嵌 pnpm（自切 v10.11.0），按 ta2-test-baseline.md 配方

## 1. 逐项结论表

| # | 审核项 | 结论 | 关键证据 |
| --- | --- | --- | --- |
| D1-① | when/execute 全组更新后绿 | **通过** | `when (0.2 register condition)` 组断言逐字保留（改名前后 diff 仅标题行差异）；execute 组 7 例未动、全绿 |
| D1-② | 非多模态负面用例存在且真实断言 + 多模态正面 | **通过** | 主负面例 `0.3 gating negative: a non-multimodal modelSelection keeps the tool out of the registry` 断言 `registry.get('mm_view_image', agent) === undefined` 且 `registry.getAll(agent)` deepEqual `[]`——对真实 registry 状态断言，非空转；辅助负面例（无可解析路由）+ 正面例（capable Agent 在 `get`/`getAll` 均可见）齐备 |
| D1-③ | entry.test.js 接线更新 | **通过** | 0.2 接线用例改名但断言体逐字相同（`git show b143ae4^:tests/entry.test.js` 对照）；新增 0.3 接线用例断言 include 路径、`registeredTools.length === 0`（无双参 register）、pre-step 监听器照常、capable Agent 在被 include registry 中可见 |
| D1-④ | 全量测试自跑（node 22） | **通过** | 本审核实跑：b143ae4 → **97/97**，a332bc0 → **99/99**（`# pass`/`# fail 0`），pretest tsc 通过；83 基线见 ta2 干净 clone 报告 |
| D1-深核2 | AgentScopedToolRegistry 镜像保真 | **通过（偏差三条，均无行为影响，见 §2）** | get/getAll/set 含 throw 文本逐条语义一致；set 的"未注册名 throw"消息与上游逐字符相同 |
| D1-深核3 | 四挂点 + 并发语义 | **通过** | 四挂点全部落位且与官方迁移步 3 及 tool-web `readiness.ts` 同构；并发三语义（新查作废旧答 / 进行中沿用旧答 / 卸载后丢弃）齐备；去重键粒度偏差执行者已披露且合理（见 §3） |
| D1-核4 | 0.2 兼容：回退逐字等价 + agents 锚 | **通过** | 回退分支 `ctx.tools.register(toolDefinition, { when: whenHandler })` 与迁移前 `src/index.js:52-53` 行为逐字等价（唯一差异：`imageCapable` 提升模块级、显式传 `llm`，闭包解析到同一 `ctx.llm`）；锚点复核：dsh-v0.2.2-rc.5 `agent/src/index.ts:260` 与 dsh-v0.3.0-rc.1 `:304` 均为 `super(ctx, 'agents')`，且两线 `get(id)`/`list()`/`model.current()` 签名一致（0.2:580/588、0.3:648/656；model-selection.ts 0.2:105 / 0.3:106） |
| D1-核5 | 双参残留 grep（判据⑤） | **通过** | 代码中唯一双参 `src/tool.js:306`，位于 feature-detect 回退分支内，:304-305 有 0.2.2-rc.5 源码锚注释；其余命中（:9/:260/:288）均为注释；`src/index.js` 零 register 调用 |
| D1-核6 | 计数净增核对 | **通过** | D1 tests diff：`+test(` 16 行、`-test(` 2 行，2 行均为改名（断言体保留，已逐字比对）；实际新增 tool.test.js +13、entry.test.js +1 = 净 +14，83→97；D2 +2，97→99；无删例 |
| D2-验收 | fake A/B 忠实度 + 变异声明属实 | **通过** | fake A 收 ≠1 实参抛 `client api: pluginManager/listBundles expected 1 argument(s), got N`（与 0.3 网关实消息同格式）；fake B 收任何实参抛 `expected 0 argument(s), got N`（与 0.2 网关对齐）。变异复做（本审核独立执行）：临时改回 `listBundles()` → `not ok 6` / `not ok 7`、8 pass / 2 fail，与执行者自述逐字一致；其中用例 7 变红源于轨迹断言 `[0] ≠ [1, 0]`——用例钉住的是调用形态序列而非仅结果，忠实度更强。还原后全量 99/99 复绿 |
| D2-深核8 | arity 判定 | **通过（结论：维持现状，见 §4）** | 两线 prepareInvocation（0.2:499-517 / 0.3:501-519）同步抛**普通 Error**、消息 `client api: <endpoint> expected <N> argument(s), got <M>`，直读源码核对一致；非 arity 错误在 catch 体 `throw error` 原样上抛，不吞 |
| D2-核9 | 0.2 descriptor 零参三源 | **通过** | ① `git show dsh-v0.2.2-rc.5:packages/boot/plugin-manager/src/index.ts` 第 500 行 `listBundles(): Promise<BundleInfo[]>`（`@Remote` 在 :499）——锚精确；② api-catalog（tool-cordis/src/api-catalog.ts:2481-2483）`parameters: []`；③ `cancellation` 仅当方法声明 signal 形参时置位（access.ts:51），listBundles 两线均无 → `expected` 恒等于形参数；无 lookup/projection 形参。0.3 侧对照亦复核：plugin-manager :526 单参、api-catalog（cordis-host-runner/src/api-catalog.ts:3729-3731）`parameters: [{ name: 'options', … }]`、官方 client 自调 `listBundles({})`（manager-store.ts:1168、plugin-reference.ts:110） |
| D2-核10 | warn-only 语义未变 | **通过** | D2 diff 在 watchDisableHandover 内仅改一行读调用；外层 catch 体 `console.warn('[mm-resilience] disable handover skipped:', …)` 逐字未动；listBundlesCompat 对非 arity 错误原样上抛 → 同一 catch → 同一 warn，不新增抛出路径 |
| 综合-11 | 清单外改动 | **通过** | D1 触碰 src/index.js、src/tool.js、tests/entry.test.js、tests/tool.test.js、tb-exec-log.md（任务书指定证据落位）；D2 触碰 client/index.js、tests/client.test.js、tb-exec-log.md。逐 hunk 过目：无任务无关文件/行为改动；src/tool.js 内 execute 严格路由门逐字保留为第二道闸 |
| 综合-12 | 分支仅两提交 | **通过** | `git log --oneline main..fix/host-0.3-adaptation` = a332bc0、b143ae4；merge-base = bdd15bd = main 头；docs/ 下均为未追踪产物（status 确认） |

## 2. 深核·镜像保真（D1 核2 详表）

对照对象：自建 `AgentScopedToolRegistry`（src/tool.js:86-140） vs `git show dsh-v0.3.0-rc.1:packages/core/tools/src/agent-tools.ts`（含基类 native-registry.ts / entries.ts）。

逐条语义核对：

- `get(name, scope)`：上游 `scope !== undefined && added.get(scope)?.has(name) !== true → undefined，否则查本体+included 源`。本地同守卫 + 查 `#entries`。**一致**（本地无 included 源，不可能产生上游的歧义候选路径）。
- `getAll(scope)`：上游 unscoped 返回全量、scoped 无 added 集返回 `[]`、有则按名过滤。本地逐句相同（`[...#entries.values()]` 保持插入序）。**一致**。
- `set(agent, names)`：上游先对 `super.getAll(agent)` 校验、未知名 throw `cannot add unregistered tool(s) "x" to an Agent`、再 `added.set(agent, new Set(names))`。本地校验面为 `#entries`，**throw 消息与上游逐字符相同**，WeakMap 写法相同。校验面差异仅在"上游接受来自 included 源的名字"——本地是叶子 registry、永不 include 他人，此差异在本用法下不可达。**一致（本用法）**。
- unscoped 全量视图（目录/限制/冲突检查先行可见）：一致；且 0.3 宿主消费面实读核实——`ctx.tools.include()` 契约为 `Pick<ToolRegistry, 'get' | 'getAll'>`（0.3 tools/src/index.ts:224），include 时仅调 `registry.getAll()`（unscoped）查冲突，步内经 `ToolLayer.candidates/names` 与 entries.ts `collectToolCandidates/findToolCandidate` 透传 viewing scope 读 `getAll(scope)`/`get(name, scope)`。本地类恰为该读取面的等价实现。
- dispose 语义：上游 "disposing the Agent drops its set"（WeakMap GC）；本地同 WeakMap。**一致**。

偏差清单（均为无行为影响的窄化，非驳回项）：

1. 本地 `register(tool)` 不做 `assertToolDefinition` 校验（output schema/timeoutMs/保留名 run_code），重名静默覆盖而非 throw "already registered"。本插件经 `ctx.effect` 恰注册一次、自带合法 `output`（0.2 线 register 在迁移前即以同一校验通过），差异不可达；若未来在该 registry 上注册第二个工具需自带校验意识。
2. 本地无 `include()`（不能作复合 registry 组合他人）；本用法不需要，且 `ctx.tools.include` 宿主侧只读 get/getAll。
3. 构造无诊断 label（上游 `NativeToolRegistry('an Agent tool registry')`）——纯诊断面。

## 3. 深核·四挂点与并发（D1 核3 详录）

对照正本：`git show dsh-v0.3.0-rc.4:docs/upgrade-guide/v0.2.3-alpha.2/tool-registry-roots/guide.zh.md` 迁移步 3，参考实现 dsh-v0.3.0-rc.1 `packages/web/tool-web/src/readiness.ts`（`addWhenRouteReady`）。

| 挂点（官方要求） | 实现位置 | 对照结论 |
| --- | --- | --- |
| `agent/created` 收到时 set | src/tool.js:330，`await check(agent)` | 与 tool-web 逐句同构（创建期等待首个答案） |
| 条件输入事件（model/selection、request/header） | :331-339，`ctx.agents.get(session.id)` 定位后重查，同路由对去重 | 同构；去重键为 provider+model 对（tool-web 为 provider 单键）——执行者已披露；本插件能力判定粒度是 per-model 的 inputModalities，去重键随判定粒度走，合理且更保守（不会漏检），非偏差缺陷 |
| 预设内 `agent-preset/selected` | :332/:337，命中无条件重查 | 同 tool-web 对 preset 的保守处理 |
| 加载时 `ctx.agents.list()` 全量 | :340 后台逐 Agent 检查 | 同 `checkAll()` |

并发语义三件套全部落位且与 tool-web 同构：WeakMap 最新检查身份比较（新查作废旧答案，:319-325）；检查进行中不阻塞、沿用上一答案（registry.set 仅在落定时替换）；`closed` 旗由 effect disposer 置位（:314-315），卸载后落定的答案丢弃（:324）。工具隐藏态显式化：不可达路由/非多模态一律 `set(agent, [])` 而非只不清除——与上游"空列表隐藏一切"语义吻合。

事件名与负载两线核实：`agent/created`（`{ agent }` 负载）、`session/event`（`(session, event)`）、判别符 `model/selection` / `request/header` / `agent-preset/selected` 在 dsh-v0.3.0-rc.1 均存在（tool-web 同款消费）。`ctx.effect(fn, label)` 双参形态为 cordis 4.1.0 实装 API（node_modules lib/types/fiber.d.ts:161-163）。0.2 回退分支早退于任何挂点注册之前——0.2 线不会挂上 0.3 专用监听器。

## 4. 深核·arity 判定评估（D2 核8 结论）

两线直读（0.2:499-517 / 0.3:501-519 `prepareInvocation`）：

- 抛型：`throw new Error(...)` 普通 Error，非 TypeError——执行者"不采纳 instanceof TypeError 分支"的裁定与源码一致。
- 消息：`client api: pluginManager/listBundles expected N argument(s), got M`；当方法声明 cancellation 时为 `expected N business argument(s) plus an optional AbortSignal`——该变体**不匹配** `/expected \d+ argument/i`，但 listBundles 两线均无 signal 形参（§1 核9），变体不可达。
- 同步本地抛、先于任何 wire 流量（454/487 行调用点在其前）——"零网络成本重试"自述属实。

收紧/放宽评估：现状匹配两已验证代次的精确格式。放宽（如仅匹配 /argument/i）会让携带 "argument" 字样的无关业务错误（经同一 promise 链上浮的服务端错误）触发一次无意义重试——仍是 warn-only、无崩溃面，但扩大误回退面无收益；收紧到全字面量则对 got 计数等脆弱。**结论：维持现状**。残余风险：未来 0.3.x 若改写消息措辞，fallback 将静默失配，通道退化为迁移前的 warn-only 行为（不崩溃、单条 warn 可观测），属可接受降级；D9 双 profile 冒烟（任务书④明确归 D9）可在真宿主上兜住该风险。

## 5. 审核过程痕迹

- 变异验证在 `/tmp` 独立 git worktree（a332bc0）内执行，`git checkout --` 还原后复跑全量 99/99，worktree 已 `git worktree remove` 清除；源仓全程零 tracked 文件改动（审核后 `git status --porcelain` 与审核前一致，仅原有未追踪 docs + 本报告）。
- 源仓本机跑测试再生的 `.compiled/form-model.js` 为 pretest 产物（.gitignore 第 4 行），属测试命令必然副产物。
- 本审核自跑测试计数：b143ae4 = 97/97；a332bc0 = 99/99；变异态 client 组 = 8 pass / 2 fail（not ok 6、not ok 7）。

## 6. 总判定

**通过**。12 项审核项全部通过，无驳回项。执行日志自述与实物逐项相符（含两处自披露偏差：去重键粒度、registry 自建裁定——均经源码复核成立）。遗留事项均按任务书归属 D9（沙箱双 profile 冒烟）与 D3（声明面），不构成本门退回条件。
