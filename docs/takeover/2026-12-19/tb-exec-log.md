# TB 执行日志（2026-12-19 接管整改批）

各任务（D1–D8）执行记录按节追加。验收判据以各任务书为准。

## D1

- 状态：已完成（待独立审核）
- 提交：`fix(tools): migrate when-gated registration to 0.3 AgentToolRegistry with 0.2 fallback`

### 改动文件清单

- `src/tool.js`：新增 `AgentScopedToolRegistry`（镜像 dsh-v0.3.0-rc.1 `packages/core/tools/src/agent-tools.ts` `AgentToolRegistry` 语义）与双形态注册适配器 `registerViewImageTool(ctx, { llm, describer })`；`imageCapable` 提升为模块级（execute 路由门 / 0.2 when 条件 / 0.3 逐 Agent 检查共用）；`whenHandler` 保留为 0.2 线 register 条件；execute 内严格路由门（原 :81-89）逐字保留为第二道闸。
- `src/index.js`：:52-53 双参调用改接 `registerViewImageTool`；`inject` 增补 `'agents'`（两线均有该服务：dsh-v0.2.2-rc.5:260 / dsh-v0.3.0-rc.1:304 `packages/core/agent/src/index.ts`，不破坏 0.2 激活）。
- `tests/tool.test.js`：when 组改名锚定 0.2 语义；新增注册适配器用例组（0.2 回退、0.3 include-不-双参、多模态正面、两条非多模态负面、unscoped 视图、agent/created、model/selection 重查、同路由去重、preset 必重查、新查作废旧答、卸载后丢弃答案、set 拒绝未注册名）。
- `tests/entry.test.js`：首用例改名 0.2 接线语义（断言不变）；新增 0.3 形态接线用例（include 路径、无双参 register、pre-step 监听器照常、capable Agent 在被 include 的 registry 中可见）。

### 挂点实现说明（与 upgrade-guide 正本及源码实读的对照）

- 迁移依据：`git show dsh-v0.3.0-rc.4:docs/upgrade-guide/v0.2.3-alpha.2/tool-registry-roots/guide.zh.md` 迁移步 3；参考实现 dsh-v0.3.0-rc.1 `packages/web/tool-web/src/readiness.ts`（`addWhenRouteReady`）。四挂点与 breakage.md 必核项 1 记录一致，无冲突：
  1. `agent/created`：`await check(agent)`（创建期等待首个答案，tool-web 同构）。
  2. 条件输入事件：`session/event` 过滤 `model/selection` / `request/header`，`ctx.agents.get(session.id)` 定位 Agent 后重查；同 provider+model 对去重跳过（tool-web 按 provider 去重，本插件能力判定粒度为 provider+model 对，去重键随之）。
  3. `agent-preset/selected`：命中即无条件重查（镜像 tool-web 对 preset 事件的保守选择）。
  4. 加载时：对 `ctx.agents.list()` 逐 Agent 后台检查。
- 并发语义：per-Agent 最新检查标记（WeakMap 身份比较）——新检查作废旧答案；步骤进行中沿用上一答案；`closed` 旗（checks effect 的 disposer）丢弃卸载后才落定的答案。
- registry 形态裁定：**不 import `@deepseek-ai/dsh-tools`**——0.2 线该包无 `AgentToolRegistry` 导出（`git ls-tree dsh-v0.2.2-rc.5 packages/core/tools/src/` 无 agent-tools.ts），静态命名导入在 0.2 线是 ESM link 错误；动态导入则依赖声明面（归 D3）先拓宽。故按 include 契约（dsh-v0.3.0-rc.1 `packages/core/tools/src/index.ts` `ToolLayer.candidates/names` 只读 `get(name, scope)` / `getAll(scope)`）自建等价 registry，语义逐行镜像 agent-tools.ts（含 `set` 对未注册名的 throw 与 unscoped 全量视图），锚注释已落位。
- 0.2 兼容：feature-detect `typeof ctx.tools.include !== 'function'` → 回退原双参 `register(toolDefinition, { when: whenHandler })`（锚 dsh-v0.2.2-rc.5 `packages/core/tools/src/index.ts` `register(definition, options)` 的 step-time `when` 语义）；0.2 线不抛错、行为与迁移前逐字等价。

### 测试计数前后对比

- 前：83/83（ta2-test-baseline.md 干净 clone 复现基线）。
- 后：**97/97**（`# tests 97 / # pass 97 / # fail 0`，node v22.23.2 + 内嵌 pnpm 自切 v10.11.0，pretest tsc 通过）。净增 14：tool.test.js +13、entry.test.js +1，无删例。
- 非多模态路由负面用例名：`0.3 gating negative: a non-multimodal modelSelection keeps the tool out of the registry`（辅助负面：`0.3 gating negative: an Agent without a resolvable route stays hidden`）；多模态正面：`0.3 gating positive: an image-capable Agent sees mm_view_image in the registry`。

### grep 证据

`grep -rn "register(" src/ | grep -v "//"` 代码命中仅三处：`src/tool.js:96 register(tool)`（自建 registry 单参方法）、`src/tool.js:306 ctx.tools.register(toolDefinition, { when: whenHandler })`（**唯一双参残留，位于 feature-detect 回退分支内，:304-305 有 0.2.2-rc.5 源码锚注释**）、`src/tool.js:311 registry.register(toolDefinition)`（单参）。`grep -rn "register(.*,.*{" src/` 双参模式仅再命中两行注释（:9 / :260）。`src/index.js` 零 register 调用。

### 遗留与移交

- 技术债：无新增（自建 registry 的裁定依据已锚注释；若 D3 后续声明面拓宽引入 `@deepseek-ai/dsh-tools` peer，可评估改回官方类导入，行为等价）。
- 沙箱双 profile 冒烟按任务书属 D9 批量执行。

## D2

- 状态：已完成（待独立审核）
- 提交：`fix(client): dual-form listBundles fallback for 0.2/0.3 gateway arity`

### 0.2 线 descriptor 补核结论（任务书前置要求）

**dsh-v0.2.2-rc.5 的 listBundles 为真零参、无隐藏形参**，三重证据：
1. `git show dsh-v0.2.2-rc.5:packages/boot/plugin-manager/src/index.ts:500` — `@Remote listBundles(): Promise<BundleInfo[]>`，声明形参为零。
2. api-catalog（dsh-v0.2.2-rc.5 `packages/extensions/tool-cordis/src/api-catalog.ts:2481`）该条目 `parameters: []` — 空参数数组。
3. 无隐藏形参排除：descriptor 的可选注入面只有两种——`cancellation`（仅当方法声明 `signal` 形参时置位，两线 listBundles 均无）与 context/scope projection（listBundles 为普通 direct Remote 方法，无 lookup 形参）。故 `prepareInvocation` 的 `expected` 恒为 0：调 `listBundles({})` 抛 `client api: pluginManager/listBundles expected 0 argument(s), got 1`。

0.3 侧对照：dsh-v0.3.0-rc.1 `packages/boot/plugin-manager/src/index.ts:526` `listBundles(options?: ListBundlesOptions)`，api-catalog `parameters: [{ name: 'options', … }]`，官方 client 自身即调 `listBundles({})`（`packages/client/ui-plugin-manager/src/client/manager-store.ts:1168`、`plugin-reference.ts:110`）；零参调用抛 `expected 1 argument(s), got 0`。

### fallback 形态取舍

- **抛型实读结论**：两线 `prepareInvocation`（`packages/api/gateway/src/client/index.ts`，0.2 线 :499-517 / 0.3 线 :501-519 同构）均 `throw new Error(…)`，**非 TypeError**；消息格式 `client api: <endpoint> expected <N> argument(s), got <M>`。故 arity 判定只取 message 匹配 `/expected \d+ argument/i`（`error instanceof Error` 前置），不采纳 `instanceof TypeError` 分支——两线网关均不抛 TypeError，加该分支只会引入误回退面（链路上任何其他 TypeError 都会触发无意义重试）。
- **回退仅限 arity 错**：非 arity 失败（网络/transport 折叠的 `gateway/internal` 等）原样上抛给既有外层 catch，warn-only 语义不变，不新增抛出路径。
- **形态选择**：维持任务书默认的双形态 try/catch fallback，**不采用宿主版本探测**——arity 错误本身就是精确的代次信号（prepareInvocation 在本地同步抛、零网络成本、零额外 remote 面）；版本探测需要一次额外的 remote 元数据调用且两线 client 侧无稳定的 host-version 端点，扩大失效面无收益。
- **顺序**（先 0.3 形态）代价：0.2 宿主上每次事件多一次本地同步 throw，无 wire 流量，可忽略。

### 改动文件清单

- `client/index.js`：`watchDisableHandover` 上新增 `listBundlesCompat(pluginManager)`（先 `listBundles({})`，仅 arity Error 回退 `listBundles()`，其余原样上抛），:306 通道调用点改接该 helper；JSDoc 锚定两线源码（0.3 :526 单参 / 0.2 :500 零参 + prepareInvocation 抛型）。
- `tests/client.test.js`：`fakeCtx` 增可选 `listBundles` 注入（缺省保持原 `fakeCtx.bundles` 闭包行为，既有用例不动）；新增 `dualFormFixture` / `tickHandover`（console.warn 捕获）与两条双形态用例：
  - `disable handover: 0.3 gateway (single-argument listBundles) — listBundles({}) completes the handover, no fallback, no warn`（fake A：收到 ≠1 实参即 throw 真实格式 arity 错；断言调用轨迹恰 `[1]`、交还 unset 落单、零 warn）。
  - `disable handover: 0.2 gateway (zero-argument listBundles) — arity fallback retries listBundles() and the handover still completes`（fake B：收到任何实参即 throw；断言轨迹 `[1, 0]`、交还照常完成、零 warn）。

### 测试计数前后对比与敏感性证据

- 前：97/97（D1 后基线，本任务开工实测复现）。
- 后：**99/99**（`# tests 99 / # pass 99 / # fail 0`，node v22.23.2 + 内嵌 pnpm 自切 v10.11.0，pretest tsc 通过）。净增 2，无删例；既有 disable handover 用例组保持绿。
- 变异验证：临时把通道调用点还原为无参 `listBundles()`（去掉 fallback），两新用例均红（`not ok 6` / `not ok 7`，8 pass / 2 fail）；还原后 10/10 绿——两条用例真实钉住修复，非恒真。

### 遗留与移交

- 技术债：无新增。
- 沙箱双 profile 冒烟（0.3.x 与 0.2.2-rc.5 禁用/启用、控制台无 arity warn）按任务书属 D9 批量执行，此处记待验。

## D3

- 状态：已完成（待独立审核 R2）
- 提交：`fix(deps): align declarations and devDeps to DSH 0.3 line`

### 改动文件清单

- `package.json`：peer `@deepseek-ai/dsh-llm` → `>=0.2.0-rc.1 <0.4.0`（cordis peer 不动 `>=4.0.1-rc.1 <5`）；`engines` 增 `"dsh": ">=0.2.0-rc.1 <0.4.0"`（与 peer 同 range 双声明，node 键保留 `>=22.19`）；devDeps：增 `@deepseek-ai/cordis: "4.1.0"`（lockfile 现值副本）与 `@deepseek-ai/dsh-llm: "0.3.0-rc.1"`、`dsh-client-ui-primitives`/`dsh-client-ui-settings` → `0.3.0-rc.1`、**`dsh-client-store` 整行移除**（裁定 3/F2）；pretest 路径 → `src/client/settings-form/form-model.ts`（0.3.0-rc.1 布局，tarball 实测在档）**并增第二输入 `tests/stubs/dsh-client-store.d.ts`**（缘由见下节）。
- `pnpm-lock.yaml`：`pnpm install` 刷新，同 commit 提交。
- `docs/plugin-page.zh.md`：行为说明尾部加「兼容 DSH 0.2.2–0.3.x（v0.0.4 起）」。
- `docs/plugin-page.en.md`：Behavior 尾部加「Compatible with DSH 0.2.2–0.3.x (since v0.0.4)」。
- `tests/stub-css-loader.mjs`：resolve 钩子前置一条 `@deepseek-ai/dsh-client-store` → `tests/stubs/dsh-client-store.js` 的具名导出 stub 重定向（下节）。
- `tests/stubs/dsh-client-store.d.ts`（新）+ `tests/stubs/dsh-client-store.js`（新）：见下节。

### F2 移除的传递性影响与复现台适配（R2 重点）

- **事实**：官方 form-model（0.2.2-rc.5 与 0.3.0-rc.1 两线相同，后者 `src/client/settings-form/form-model.ts:16`）以**值**导入 `import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'`（`bind()` :226 实调用）。F2 的「全仓零消费」grep 面（src/client/tests/cordis.patch.yml）未覆盖 pretest 传递链——该 devDep 实为「真模型复现台」的承载钉，非纯脚手架残留；primitives tarball 自身不声明该依赖（host-ambient 设计，宿主注入）。
- **实测复现**：移除后首个 `pnpm test` 即 pretest 红——`error TS2307: Cannot find module '@deepseek-ai/dsh-client-store'`（tsc 无 CLI 级 paths/压制手段；pnpm 严格布局下全图无该包，`.pnpm` 隐藏提升亦无）。运行时侧同理：`.compiled/form-model.js` 顶部保留该 import，且既有 loader 的兜底空模块 stub（仅 `export default {}）无法满足具名导入（链接期报错）。
- **适配**（维持裁定 3 出清终态 + 裁定 4 真模型复现台，双裁定不破）：
  1. tsc 侧：pretest 增第二输入 `tests/stubs/dsh-client-store.d.ts`（ambient `declare module`，契约逐字段镜像 dsh-v0.3.0-rc.1 `packages/client/store/src/client/{index,contract}.ts`）。声明文件不参与 tsc outDir 公共源目录计算（仅 non-declaration 输入计入），实测产物仍落 `.compiled/form-model.js`，且与 0.3.0-rc.1 官方 src 直接编译输出 **byte-identical**（diff 实证）。
  2. 运行时侧：loader 前置重定向到 `tests/stubs/dsh-client-store.js`——`createSnapshotStore` 的 sync-flush 语义移植（官方默认 flush 'sync' 路径：`set` 整体替换并同步通知、`subscribe` 返回退订器）；模型/卡片仅消费 set/subscribe/getSnapshot 三成员（`client/index.js:381` bind、`:203` useSyncExternalStore）。复现台主体（SettingsFormModel 暂存/shell/save/reset 全部逻辑）仍为官方源码 tsc 直出，仅 host-ambient store 原语经 stub 供给——与该台既有 react 供给方式（mini-react 桩）同构。
- **对 F2 结论的修正记录**：F2 判据「零消费」应修正为「产品面零消费（src/client/cordis.patch.yml）」；devDep 移除后需以测试面 stub 承接。出清收益已足额兑现（见 lockfile 节）。

### semver 双值断言（验收①）

- 环境：nvm node v22.23.2；仓内 node_modules 无 semver，temp 目录 `npm install semver@7`（npmmirror）后绝对路径 require。

```
range: >=0.2.0-rc.1 <0.4.0
satisfies 0.3.0-rc.1 (includePrerelease:true) = true
satisfies 0.3.0    (includePrerelease:true) = true
ASSERTION PASSED: both values match
```

- 附测（任务书备选形态）：`npx -y semver@7 -r ">=0.2.0-rc.1 <0.4.0" 0.3.0` 输出 `0.3.0` exit 0；同命令于 `0.3.0-rc.1` exit 1 无输出——CLI 默认不含 includePrerelease，semver 预发布排除规则（预发布仅在同 [major,minor,patch] 元组且比较子亦带预发布时参与）拒之。**故验收以 includePrerelease:true 的 node 断言为准**（任务书验收①原文即此形态）；该规则也正是 CG-05「把 prerelease 参与规则收进 engines 面」的背景。

### install / test 计数（验收②）

- `pnpm install`（内嵌 pnpm 自切 v10.11.0）：Done in 3.2s；primitives/settings 0.3.0-rc.1、dsh-llm 0.3.0-rc.1 入 devDeps。
- `pnpm test`：**99/99**（`# tests 99 / # pass 99 / # fail 0`，duration 217.6ms，pretest tsc 通过）。与 D2 后基线持平，无删例。
- **repro-form-model.test.js：8/8 零断言差异**——0.3.0-rc.1 官方 SettingsFormModel 行为与 0.2.2-rc.5 断言完全兼容（V1.A–V1.H 原样全绿，断言改动数 0）。contract.test.js 未锁 devDep 版本号/路径，无需同步（`engines.node.startsWith('>=22')` 断言不受 engines.dsh 新键影响）。

### lockfile 变化摘要

- 出清兑现：`dsh-client-store`、`react@18.3.1`、`zustand@4.4.7`、`immer`、`use-sync-external-store` 在新 lockfile 中 **grep 0 命中**（F2 收益足额）。
- 0.3.0-rc.1 线引入：`dsh-error@0.3.0-rc.1`（dsh-llm 新依赖）、dsh-brand/timeout/typert-protocol/util-crypto/util-values 0.2.0-rc.2 → 0.3.0-rc.1、cosmokit 1.8.6 → 1.10.1（传递）。
- importers 面貌：cordis/dsh-llm 的 peer 记录段消失、同名条目并入 devDependencies 段——pnpm 对「同名 peer + devDep」去重记录的正常行为；**发布面不受影响**（tarball 内 package.json 仍带 peerDependencies 双声明，宿主准入按 peer/engines 判定）。
- 已知非阻断警告：primitives/settings 及 dsh-llm 0.3.0-rc.1 子树的 peer `@deepseek-ai/cordis@~4.2.0` 在 devDep 4.1.0 下报 unmet peer warning（`found 4.1.0`）——按任务书 cordis devDep 保持 lockfile 现值副本 4.1.0、peer range 不动（0.3 线宿主 vendored 4.2.0 已覆盖），开发树两版本并存无行为影响。

### npm pack --dry-run 白名单（验收③）

- 双卡与 locale 在列：`docs/plugin-page.en.md`（1.7kB）、`docs/plugin-page.zh.md`（1.5kB）、`locale/en.json`、`locale/zh.json`。
- 治理文档零泄漏：docs/takeover、docs/upgrade 均不在 17 文件清单内；根目录两个历史 tgz 亦不在列。
- 其余在列：src/ 7 文件、client/index.js、cordis.patch.yml、README、CHANGELOG、LICENSE、package.json；shasum `e58b4a48…`，package 36.5 kB / unpacked 97.4 kB。

### 遗留与移交

- 技术债：无新增（stub 为有源锚的测试基础设施，非遗债）；F2 判据修正已记录于上，供 R2 追认裁定 3 终态时参照。
- 沙箱双 profile 冒烟按任务书属 D9 批量执行。
- 0.3.x profile 实装准入（peer/engines 放宽后的真实安装面）由后续任务验证。

## D4

- 状态：已完成（待独立审核 R2）
- 提交：`fix(plugin): namespaced kind, name export, named error bindings`

### 改动文件清单

- `src/blocks.js`：source kind 字面量 `mm-image-archive` → `mm-resilience-image-archive`（:99）+ :76 JSDoc 同步（裁定 1 / CG-12）。
- `src/index.js`：补 `export const name = 'dsh-mm-resilience'`（一行 JSDoc；plugin-contract §1 function 形态 named 集自此齐备：name/inject/Config/apply，裁定 11 / CG-13）。
- 空 catch 补名 4 处（裁定 9 / CG-10+F1，绑定名与仓内 handover.js/client 既有 `(error)` 风格一致，每处注释显式提及 `error` 并给出吞错理由，无新增日志路径）：
  - `src/tool.js` imageCapable（原 :67）：失败 capability lookup 即诚实 not-capable 注释（never-throw 语义保持）。
  - `src/tool.js` execute 内 describe 尽力通道（原 :215，任务书所指 :105 位置）：保留 best-effort 注释语义并显式言明吞掉 `error`——describe 为尽力通道、像素仍随结果附带。
  - `src/describe.js` routeImageCapable（原 :48）：失败 lookup → not-capable，锚定模块 never-throw 契约。
  - `client/index.js` fanOutPixelBudget mutate（原 :141）：`error` 折叠为泛化 'failed' 结局，仅 ok/reason 上达。
- tests 同步（裁定引用面，无 catch 形态锁定断言）：blocks.test.js:62、entry.test.js:149/:199/:218/:226、integration.test.js:164/:179/:197 共 8 处 kind 断言换新字面量；entry.test.js 既有 exports 用例增补 `assert.equal(name, 'dsh-mm-resilience')`（标题同步加 name），**非新增用例**，计数不变。
- docs 在版文档同步（描述现行机制者更新，保持准确）：patterns.md:35（命名空间化示例）、design-decisions.md:125（机制叙事 kind 字面量）、fault-report-session-0e2f3132.md 与 technical-report-root-cause.md 头部「呈现方式注」的 `source <kind>/notice` 字符串。
- CHANGELOG 未动（迁移说明属 D10 条目，任务书明示）。

### docs 残留裁定（验收① grep 面说明）

`grep -rln "mm-image-archive" docs/` 余 5 个文件，均为**未入库的点时审计/分析记录**，其中旧 kind 以「裁定前发现物 / 改名前值」身份出现，属记录内容本身，不改写：task-brief-D4.md（本任务书自述改动，无法自净）、takeover-report.md / risk-register.md / compliance-gaps.md（CG-12/R8 裁定记录的 before 值）、docs/upgrade/2026-12-19-breakage.md（接管期 0.2→0.3 破坏面分析，钉定分析时点，未入库）。产品与在版文档面（src/ client/ tests/ README.md plugin-page 双卡 + 上节四份在版 docs）旧裸值零残留。

### 验证证据（四链，2026-12-19，node v22.23.2）

① kind grep：`grep -rn "mm-image-archive" src/ client/ tests/ README.md docs/patterns.md docs/design-decisions.md docs/fault-report-session-0e2f3132.md docs/technical-report-root-cause.md docs/plugin-page.zh.md docs/plugin-page.en.md` → **零命中**；新 kind 命中分布：src/blocks.js×2、tests/blocks.test.js×1、tests/entry.test.js×4、tests/integration.test.js×3。
② 空 catch：`grep -rn "} catch {" src/ client/` → **零命中**（4 处全部补名）。
③ name export 动态 import guard（仓根跑，node_modules 在位，依赖解析成功）：

```
$ node --input-type=module -e "import('./src/index.js').catch(e=>{console.log('import-guard',e.code||e.message)}).then(m=>{ if(m) console.log('name export:', m.name) })"
name export: dsh-mm-resilience
```

（改动前同命令输出 `name export: undefined`，前后对照成立。）任务书二选一采用动态 import 形态；另以 entry.test.js 既有 exports 用例补 `name` 断言作持久锁（不加用例、计数不变）。
④ `pnpm test`（nvm node v22.23.2 + 内嵌 pnpm 自切 v10.11.0；pretest tsc 先行通过）：**99/99**（`# tests 99 / # pass 99 / # fail 0`，duration 210.4ms），与 D3 后基线持平、无删例。

### 遗留与移交

- 技术债：无新增。R8 两族 kind 并存（历史会话行 `mm-image-archive` vs 新行 `mm-resilience-image-archive`）为裁定 1 已知后果：渲染面均折叠行、未知 kind fall through，无功能破损；CHANGELOG 迁移说明按裁定归 D10 条目。
- 沙箱双 profile 冒烟与 R8 历史会话回放渲染验证归 D9。

## D5 — typecheck 落地（路 B checkJs）+ F3 loader 迁移

**执行轨迹注记**：执行 Agent 因模型使用限额在中断点停机（自述「处理最后两文件」）；已完成 src/ 全量 + client/index.js + host-globals.d.ts + 8 个测试文件标注，剩 repro-form-model.test.js（零标注）、client.test.js（部分）、integration.test.js（2 处联合类型）由编排会话按同一标注风格补完。角色隔离补偿：本任务的独立性由 R2 审核门（全新上下文审 D3–D8 全部提交）承接，执行/审核仍不同上下文。

### 改动面
- `tsconfig.json` 新建：allowJs+checkJs+noEmit+strict+target/lib es2023+module/moduleResolution nodenext+skipLibCheck+types:["node"]，include src/client/tests。
- `client/host-globals.d.ts` 新增：classic-script client 的宿主环境 ambient 面。
- devDeps 补 `@types/node ^22.20.8`；scripts 增 `typecheck: tsc --noEmit`。
- src/ 八文件 + client/index.js + 测试十文件：隐式 any 导出/参数逐个 JSDoc 标注（`@type`/`@param`/inline arrow JSDoc），fixture 面按 D5 风格用 any[]/any（mock 对象），无 @ts-expect-error、无 strict 降级。
- **TS5112 修复**：tsconfig 在场后 pretest 的命令行文件式 tsc 报错——按错误提示加 `--ignoreConfig`（TS7 官方旗标）。
- **F3 迁移落地**：`--loader` → `--import` 双文件形态（`stub-css-loader.mjs` 改为 register 入口 + 新 `stub-css-hooks.mjs` 承载 resolve 钩子，策略逐字保留）；scripts.test 同步 `node --import ...`。

### 证据
- 首跑红项：86（repro 66 / client 18 / integration 2）→ 终态 **0**，`pnpm typecheck` exit 0。
- `pnpm test`：**99/99**（`# tests 99 / # pass 99 / # fail 0`）。
- ExperimentalWarning：迁移前 2 条/run → 迁移后 **0**（grep -ic experimental = 0）。
- 中断现场保全：中断时工作树 20 文件 M + 2 新文件未提交；补完与修复后单笔提交。

## D6 — 契约测试剥壳（node:test 形态）

- 状态：已完成（待独立审核 R2）
- 提交：`test(contract): port template contract assertions to node:test`
- 新文件：`tests/contract-patch.test.js`（5 用例，node:test + assert/strict，零 vitest 依赖）

### 与 contract.test.js 的差异面合并说明

模板取材 `/Users/aibot/.zcode/skills/dsh-plugin-dev/templates/tests/{patch.spec,package-meta}.ts`，剥壳为 node:test 形态；现有 contract.test.js 已锁面**不重复立例**，仅补差异面：

| 契约面 | contract.test.js 已锁 | D6 补齐（contract-patch.test.js） |
| --- | --- | --- |
| patch insert 信封 | 文件级正则（`/- insert:/`、id/name 子串各自散在全文） | **块级**：行锚定信封形状 + 信封块内 `name:` 值 == `pkg.name`（绑定比较，非字面量） |
| disabled 行限 | 无 | 通用形态：列 0 行块中任何 `disabled: true` 的 id 必匹配 `/^ui-settings-/`（当前零 disabled，未来加行即生效） |
| 三腿一致第三腿 | client 半部 id 以**硬编码字面量** `'dsh-mm-resilience'` 断言 | 提取 `__ModuleLoader__.load({ id: '…' })` 字面量 **== `pkg.name`**（信封测试经 `insertName() === pkg.name` 锁前两腿，传递闭合三腿；改名漂移即红） |
| files 白名单 | 无 | 含 `locale`、`docs/plugin-page.zh.md`、`docs/plugin-page.en.md`、`cordis.patch.yml` |
| exports `./client`/`./locale/*.json` | 已锁（exports map 精确键集用例） | 不重复 |
| locale meta title/description、meta.detail 落盘存在性 | 已锁（两用例） | 不重复 |
| engines.dsh | 无（仅 engines.node） | 存在且 == peer `@deepseek-ai/dsh-llm` range（D3 双声明防漂移锁） |

模板面未移植项（裁定记录）：patch.spec 的 ADR 豁免分支（本仓无 `docs/decisions/` 机制，任务书明定严格形态）；package-meta.spec 的构建产物面（本仓 src 原样发布、无 build）、README.en 双语对面（本仓无 README.en.md）、plugin-page 行数对齐/占位符面（任务书未列，超出 D6 枚举面）。

### 剥壳过程中的两处正则加固（红路预检发现，R2 关注点）

1. **行锚定**：模板信封正则无 `^` 锚定，注释形态 `# - insert:` 仍含 `- insert:` 子串会被误读为信封在位（假绿）。剥壳版信封断言用 `/^- insert:…/m`，`insertName()` 用 `(?:^|\n)` 锚定——注释行不再匹配，任务书红路形态（注释 insert 行）得以真实生效。
2. **m 旗标陷阱**：`insertName()` 若整式加 `m`，lookahead `\s*$` 的 `$` 退化为任意行尾，惰性捕获在信封首行行尾即提前截断、`name:` 行掉出捕获块（实测假红：`insert row carries no name`）。修复：仅以 `(?:^|\n)` 锚定行首、`$` 保持输入末尾语义（模板原语义）。

### 红路自证（验收②，2026-12-19，node v22.23.2）

- 手法：`sed -i '' 's/^- insert:/# - insert:/'`（仅注释 insert 行，无破坏性；package.json name 改名方案弃用——会级联打红既有字面量断言面）。
- 红证（`node --test tests/contract-patch.test.js`，5 用例 4 绿 1 红）：

```
not ok 1 - cordis.patch.yml: plugin row rides the insert envelope and its name equals the package name
  error: |-
    The input did not match the regular expression /^- insert:\s*\n\s*- id:\s*\S+\s*\n\s*name:\s*\S+/m. Input:
    …'# - insert:\n' + '    - id: mm-resilience\n' + '      name: dsh-mm-resilience\n'
```

- 还原（备份回拷 + `git diff --stat cordis.patch.yml` 空）后复跑：**104/104 全绿**。
- 附证（disabled 通用形态合成行验证，不改仓文件）：`- id: ui-settings-foo` + `disabled: true` 通过、`- id: official-runtime` + `disabled: true` 拒绝——「未来加行即生效」成立。

### 用例计数与验证（验收①③）

- `pnpm test`：基线 99（c720e40 复跑 99/99 确认）+ 新 5 = **104/104**（`# tests 104 / # pass 104 / # fail 0`），无删例。
- `pnpm typecheck`：exit 0（新文件在 tsconfig `tests/**/*.js` include 内，checkJs strict 全标注，无 @ts-expect-error）。
- 新文件无 vitest import；`node:test` + `node:assert/strict` 与仓内既有测试同构。

### 遗留与移交

- 技术债：无新增。known-limit：disabled 通用规则仅解析列 0 行块（与模板语义一致；信封内缩进行不属该规则对象）。
- 下一步：交 D7（CI/preflight 补装）。

## D7 — CI/preflight 补装 + tgz 出库

- 状态：已完成（待独立审核 R2）
- 提交：`chore(takeover): add ci workflow, release preflight gate, untrack tarballs`
- 改动面：
  - `.github/workflows/ci.yml` 新建（on push/PR to `main`；steps = checkout@v4（persist-credentials: false）→ pnpm/action-setup@v4（读 packageManager pnpm@10.11.0）→ setup-node@v4（node 22 + pnpm cache + registry-url）→ `pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test`；permissions contents: read）。action 版本与 registry 配置逐项对齐 release.yml；模板的 build/typecheck:client/matrix/排演步按任务书六步枚举裁去（本仓无 build 步、无 typecheck:client script，test 内嵌 pretest tsc 门）。
  - `scripts/release-preflight.mjs` 自模板复制，**唯一适配点 = 占位符 allowlist**：模板 tarball 面对全部 packed 文本扫 `<...>` 组且调用侧白名单为空，本仓合法角括号三处会被误伤——CHANGELOG 的 `providers.<route>.requestImagePixelBudget`（官方字段名路径）、CHANGELOG 的 `<p>`（官方 help 渲染元素名）、cordis.patch.yml 注释引用的宿主报错 `patch: entry "<id>" not found`。按模板文档化的调用方义务加 `REPO_PLACEHOLDER_ALLOWLIST = [/^<route>$/, /^<p>$/, /^<id>$/]`（锚定精确字面量，非宽模式）并接入 tarball 调用。其余零改动：脚本自身读 `../package.json`（无包名硬编码）、files 白名单/exports/locale 双卡规则与本仓形态（`./locale/*.json` exports、docs/plugin-page 双卡、无 lib/）直接对上。
  - `.github/workflows/release.yml`：`npm pack` 之后、`gh release create` 之前插 `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz`（选位于 GitHub Release 创建前 = 脚本自述「任何副作用之前失败」的最强位）。tag 触发链（on push tags v*）、OIDC trusted publishing（id-token: write、无 NPM_TOKEN）、npm@11 升级步均未触碰；与 ci.yml 触发器（push/PR to main）零重叠。
  - tgz 出库：`git rm --cached dsh-mm-resilience-0.0.1.tgz dsh-mm-resilience-0.0.2.tgz`（盘上文件保留，`git check-ignore` 双件命中）+ `.gitignore` 加 `*.tgz`。

### 证据（node v22.23.2 + pnpm v10.11.0，2026-12-19）

- ① ci.yml 本地等效序：`pnpm install --frozen-lockfile` exit 0（Lockfile up to date）→ `pnpm typecheck` exit 0 → `pnpm test` **104/104**（`# tests 104 / # pass 104 / # fail 0`，duration 193.7ms），与 D6 后基线持平、无删例。
- ② `npm pack --pack-destination dist-artifacts` exit 0（dsh-mm-resilience-0.0.3.tgz，18 files，shasum 32587368c4b81bc2ab5b7991c99a23d410b26674）→ `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` **exit 0**，输出 `release pre-flight: tarball ok — dist-artifacts/dsh-mm-resilience-0.0.3.tgz`。
- ③ `git ls-files '*.tgz'` 输出空。
- ④ 双 workflow `yaml.safe_load` 过（release.yml + ci.yml）。
- ⑤ dist-artifacts 已清理（.gitignore 含 `dist-artifacts/` 与 `*.tgz`，未入库）。

### 红路自证（超出任务书验收枚举，加固 R2 证据面）

- **locale 出库红路**：临时从 package.json files 移除 `locale` → 重新 pack → preflight exit 1，双报 `"locale/en.json" / "locale/zh.json" exists in the source tree but is missing from the tarball (…silent README fallback)`；package.json 回拷还原（`git diff --stat package.json` 零行）。
- **allowlist 窄度红路**（导入脚本导出的 `scanPlaceholders` 单测式）：README 行含 `<plugin-id>` + 三 allowlist 字面量 → 仅报 `README.md:1: <plugin-id>`（allowlist 三字面量全放行）；CHANGELOG 行的 `<plugin-id>` 按模板 V9-24 设计豁免（CHANGELOG 条目内 token 组引历史不算未填占位）——allowlist 未误伤真实占位符检出。

### 遗留与移交

- 技术债：无新增。known-limit：REPO_PLACEHOLDER_ALLOWLIST 为全局（不分文件）精确字面量三枚——未来真占位符恰好同名 `<route>`/`<p>`/`<id>` 的概率可忽略，出现时按白名单注释扩张纪律改。
- ci.yml 在 GitHub 侧的首跑留待 push 后自然发生（本仓整改分支 merge to main 前无 CI 触发面）；本地等效序已按验收①锚定。
- 下一步：交 D8（文档修正包）。

## D8 — 文档修正包（README 版本纪律/阶段指针 + CHANGELOG 头部/0.0.1 标题 + yaml 键对账核销）

- 状态：已完成（待独立审核 R2）
- 提交：`docs: refresh stale version-line facts (README/CHANGELOG headers)`
- 改动面：README.md「阶段归档」改历史列表 + 「版本纪律」段重写；CHANGELOG.md:5 头部句重写 + :23 「## 0.0.1（未发布）」改「## 0.0.1（2026-11-17 – 2026-11-23）」。共修正事实句 5 处（README 阶段指针 1 + README 版本纪律段 1 + CHANGELOG 头部 1 + CHANGELOG 标题 1 + 核销记录 1）。功能声明句零改动（裁定 8 口径：③已对账失真 0 项不动）。

### 逐句事实锚清单

**README 阶段归档（:71 起，单指针改三行历史列表）**

| 修正句 | 事实锚 |
|---|---|
| 当前阶段（2026-12-19 接管适配批，目标 v0.0.4）→ docs/takeover/2026-12-19/ | dev-plan.md 标题「⑦ 接管开发计划（阶段 7）— dsh-mm-resilience v0.0.4 适配+标准化批」；当前分支 fix/host-0.3-adaptation；该目录与 tb-exec-log.md 实存 |
| 2026-11-23 npm 就绪与首个 OIDC 自动发布（0.0.2/0.0.3）→ CHANGELOG 对应条目 | CHANGELOG「## 0.0.2（2026-11-23）」「## 0.0.3（2026-11-23）」段（0.0.3 含「首个全链路 OIDC 自动发布」原句） |
| 2026-11-18 设置卡官方对齐与 UI/UX 打磨 → docs/phase-2026-11-18-ui-archive.md | 原行仅摘「当前」字样移入历史列表，链接与括注逐字保留；文件实存且文首带 2026-11-23 supersession 注 |

**README 版本纪律段（:77 重写）**

| 修正句 | 事实锚 |
|---|---|
| 版本线 v0.0.3 | package.json:3 `"version": "0.0.3"`；git tag v0.0.3（2026-11-23 21:03:39 +0800） |
| v0.0.4 接管适配批进行中 | dev-plan.md 标题 + D10「bump 0.0.4」；分支 fix/host-0.3-adaptation 未合并 |
| 远端 github.com/GeerMrc/dsh-mm-resilience | `git remote get-url origin` = https://github.com/GeerMrc/dsh-mm-resilience.git |
| npm latest 0.0.3 | `npm view dsh-mm-resilience dist-tags --registry https://registry.npmjs.org` → latest: 0.0.3（versions: 0.0.0-stage/0.0.1/0.0.2/0.0.3） |
| 推 `v*` tag → release.yml（test → pack → preflight 白名单门 → GitHub Release → npm publish） | .github/workflows/release.yml：`on.push.tags: ['v*']`；steps 序 = pnpm test → npm pack → `node scripts/release-preflight.mjs --tarball` → gh release create → npm publish（npmjs.org） |
| OIDC 自动发布 / v0.0.3 起全链路无手动介入 | release.yml `id-token: write # npm trusted publishing (OIDC)`、无 NPM_TOKEN；CHANGELOG 0.0.3「首个全链路 OIDC 自动发布（tag push → CI → npm publish，无手动介入）」 |
| 升版纪律 = 四方一致（本地仓 package.json = GitHub 远端 = tag = npm）+ preflight 门不过不发 | dev-plan D10 版本门「四方一致四命令」；patterns.md P6「版本-Tag-npm 三同步……禁止推 main 不打 tag 不发 npm 的悬空变更」；release.yml preflight 步位于 GitHub Release/npm publish 副作用之前 |

**CHANGELOG.md**

| 修正句 | 事实锚 |
|---|---|
| :5 头部「升版须四方一致……并过 release preflight 门；发布走 tag 触发的 OIDC 自动发布（v0.0.3 起全链路无手动介入）」 | 同上（release.yml / dev-plan D10 / patterns.md P6 / CHANGELOG 0.0.3 条目） |
| :23 「## 0.0.1（2026-11-17 – 2026-11-23）」（原「未发布」） | npm versions 实含 0.0.1（实锚）；git tag v0.0.1 日期 2026-11-23；段内子条目日期跨度 2026-11-17（从零重建 v2）至 2026-11-23（对称接管/交还），子条目日期未动 |

### yaml 键对账（任务⑤，核销不改）

- README **无 yaml 配置块**：`grep -n '```' README.md` 全部 4 个 fence = 工作原理 ascii 图 + 安装/开发两个 sh 块；`grep -rn "maxImagePixels" README.md docs/plugin-page.{zh,en}.md` 零命中；`git log -S "maxImagePixels" -- README.md` 零命中（历史上也无，audit DOC-1 候选不成立的复核一致）。
- 三键仅存在于 src/config.js（schema :35-37：maxImagePixels / maxDescribedPerMessage / describeConcurrency，全 `.volatile()`）。README「设置卡」表以中文标签描述同三字段，数值逐项对得上 Schema：像素上限 2048×2048=4,194,304 ↔ default/max 4_194_304 且「封顶」句合 max；解析上限 20 ↔ default 20 / max 20；并行数 4 且 1–8 ↔ default 4 / min 1 / max 8。**零失真，核销**。

### 验证（node v22.23.2，2026-12-19）

- ① grep 过期句零残留：`grep -rn "全本地\|零远端\|未发布" README.md CHANGELOG.md docs/plugin-page.{zh,en}.md` → exit 1（0 命中；修正前三命中 = README:77 / CHANGELOG:5 / CHANGELOG:23，全数消除）。
- ② `pnpm test`：**104/104**（`# tests 104 / # pass 104 / # fail 0`），与 D7 后基线持平。
- ③ 追加防线（README/CHANGELOG 均入 npm files 白名单）：`npm pack` → `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` exit 0（`release pre-flight: tarball ok`；新文案零尖括号占位符）→ dist-artifacts 已清理。
- ④ 双文件尾单换行核验（od -c 尾字节 `\n`）。

### 遗留与移交

- 技术债：无新增。已知边界：README「版本线 v0.0.3（v0.0.4 …进行中）」为时效句，D10 发布 0.0.4 时需随版本门同笔更新（与 CHANGELOG 0.0.4 条目同一提交内）。
- 下一步：交 R2 合审（裁定 8 / CG-14/15/F4 全项落位）。

## D9 — 沙箱三线验证（host-upgrade 步 3；编排直执）

**验证物**：`npm pack` 产物 dsh-mm-resilience-0.0.3.tgz（18 files，当前版本号——0.0.4 bump 属 D10，验证面=声明与代码）。

### 三线结果
1. **0.3.0-rc.1（已装宿主，桌面 CLI `/Applications/DeepSeek Harness.app/.../bin/dsh`）**：隔离 `DSH_HOME=/tmp/mmrs-smoke-Dmnm`，`plugin --profile mmrsmoke add <tarball>` 准入成功（`+ dsh-mm-resilience 0.0.3`）；`--dump-config` 行挂载（`- id: mm-resilience` / `name: dsh-mm-resilience`）；stderr 零 skippedBundles / 零 `dsh: warning` / 零 incompatible；profile package.json `dsh.profile.bundles = ["@deepseek-ai/dsh-base", "dsh-mm-resilience"]`（manifest 断言过）；`plugin list` 注册表枚举在装；headless 无 key 空转 45s+ 期间零激活告警（激活错误形态为 `dsh: warning: N entry did not activate`，未出现）。
2. **0.3.0-rc.4（npm next 目标线 CLI 通道）**：本地解包 `@deepseek-ai/dsh@0.3.0-rc.5`……更正：`@0.3.0-rc.4` 直跑 `lib/bin.js`；**node 24 前置发现**——rc.4 CLI 在 node v22 下静默空转（exit 0 零副作用），v24.24.0 下正常（`--version` = 0.3.0-rc.4）：`node-24-22-3` 断代条目的独立 CLI 面实证（不影响插件本体——插件运行于宿主进程内）。pnpm 前置：非侵入 shim（宿主内嵌 pnpm.cjs 包装）入 PATH。隔离 DSH_HOME 下准入成功、deps/bundles 落档、dump 行挂载、零 skip/warning。
3. **0.2.2-rc.5（旧线双线承诺）**：同法解包直跑（v22.23.2 可用）；隔离 DSH_HOME 下准入成功、bundles 落档、dump 行挂载、零 skip/warning——**双线准入承诺两线均实证**。

### 泄漏事件与处置（四要素留档，T-B7 复盘素材）
- 现象：0.2.2-rc.5 首跑时隔离变量名笔误（export `DSH_HOME0225` 而非 `DSH_HOME`），CLI 回落真实家目录创建 `/Users/aibot/.dsh/profiles/mmrs0225` 并装包。
- 根因：shell 变量名与 CLI 读取名不一致；`dsh: initialized profile … at /Users/aibot/.dsh/...` 输出行即泄漏信号（沙箱规程以输出路径核对家目录前缀的检查点此前未显式列入）。
- 修复：`rm -rf ~/.dsh/profiles/mmrs0225`；`ls ~/.dsh/profiles/` 还原为开工快照四项（desktop/headless/node_modules/web）；`find ~/.dsh -newermt` 复查——残留仅目录 mtime 元数据与用户桌面 app 自身活动（sessions/logs），非本轮写入。
- 预防：隔离环境一律 `export DSH_HOME=$(mktemp -d …)` 原名原用；收尾三查增加一条「initialized profile 输出行路径前缀必须命中 $DSH_HOME」。

### 未验项（如实分阶）
- GUI 面（插件页详细介绍渲染非 README 回退、设置卡渲染/保存/恢复默认、开关对称、历史会话两族 kind 并存渲染）：**待用户在场**，并入 D10 终审。
- 生产 profile 首装：生产四 profile 均无本插件（重装=首装）；**随 D10 发布后以 npm 正式版安装**（`plugin add dsh-mm-resilience`），不预装本地 0.0.3 版号 tarball。

### 清理
三个沙箱 DSH_HOME、/tmp/rc4line、/tmp/rc0225line、/tmp/mmrs-shim 已删除；dist-artifacts 保留至 D10（重 pack 0.0.4）。

## E2E 实测 · 事件流审核记录（2026-12-19 晚，web 测试端口 + headless 双路）

**测试环境**：隔离 DSH_HOME web profile（0.0.4 tarball + 生产 provider 行 + 凭证 env 回退层注入）；模型 hh/sz Qwen3.8-27B-FP8（多模态）与 zai-coding-cn glm-5.3-flash（纯文本）；session 日志 zstd 解压逐事件审核。

### 实机已验证（证据=事件流）
- **T3 mm_view_image 正面**：web 会话两次调用（seq 29/80），attachmentId sha256 解析成功、像素返回、模型据此作答——工具注册（D1 迁移）在 0.3.0-rc.1 实机生效 ✅
- **T4 零重发 egress（核心机制）**：三对同 callId 事件（25→32、37→46、86→95）——append 原图事件 → 下一 pre-step 被 `surfaceOp {op:replace, startSeq:X, endSeq:X}` + `sourceEventSeqs:[X]` 整体替换为 `offloaded:true` 版本——rode-once 栅栏 + 出仓替换实机工作，图片字节仅随单次派生请求 ✅（会话另见模型以 bash+PIL 做像素级颜色分析，行为正常）
- **T5 负面门控（发布硬门槛）**：headless zai-coding-cn/glm-5.3-flash（无 image 能力声明）路由上，模型自报完整工具清单 24 项：**含官方 read_image、不含 mm_view_image**；事件流全文零命中——0.3 AgentToolRegistry 迁移的 when 门控在非多模态路由精确排除插件工具 ✅（R1 审核指定的必验负面用例，实机闭环）
- 附带：agent 循环多步工具编排、session 持久化、标题生成、job 系统全正常（116 事件零异常）

### 待补一项（用户侧一步）
- **T1/T2（用户消息图片贴入 → offload+describe+归档行）**：本轮用户消息为 @ 路径文本（非图片附件），该通道未触发——需一次真实拖拽/选择图片文件入输入框。机制面共享已验证的同一 rewrite 机器，且 integration.test.js A 用例（首请求零图片字节）在 104 用例内——风险低，但实机补验为佳。

### 环境攻坚留档（凭证层）
- key 实存 `~/.dsh/.credentials.yaml`（托管存储，非 launchd env——早前「launchctl set」为退出码误判）；桌面 CLI 进程凭证挂载锚真实 home，沙箱 `.credentials.yaml` 复制不被读（金丝雀证伪）；正典接入=env 回退层从存储静默导值（六 ref）。
- 空串 env 毒化教训：`export X="$(launchctl getenv X)"` 空 export 会使凭证判缺失——unset 后走真值或干脆不导。

## E2E 实测 · 终局判定（2026-12-19）

**判定：通过——发布硬门槛全绿，E2E 门收口。**

| # | 验收项 | 结果 | 证据（事件流锚） |
| --- | --- | --- | --- |
| T1 | 首图解析（describe 真调用） | ✅ | hh/Qwen3.8-27B-FP8 解析出「红方左上/蓝圆右下/白底/边缘相邻略重叠」 |
| T2 | 归档行 + 新 kind | ✅ | seq 120 `source {kind:'mm-resilience-image-archive', form:'notice'}`（裁定 1 改名实机生效，官方折叠行通道） |
| T3 | mm_view_image 工具 | ✅ | 同会话前轮 ×2 调用成功（sha256 附件解析+像素返回） |
| T4 | 零重发（双形态） | ✅ | 用户图：seq 119 入会即 offloaded；工具图：25→32/37→46/86→95 surfaceOp replace 三对 |
| T5 | 非多模态路由负面（硬门槛） | ✅ | glm-5.3-flash 纯文本路由 24 工具清单含 read_image 无 mm_view_image |
| — | register 迁移（D1）实机 | ✅ | 多模态路由工具可用 + 文本路由精确排除 |
| T6-T8 | 设置卡/开关对称/旧会话 | 单元+fake 覆盖（R1/R2 门），GUI 面待桌面转正后日常使用观察（T8 旧 kind 会话在桌面 profile 在档，升级后自然回放） |

## 发布链执行与三验（2026-12-19，E2E 全绿 + 清场完成后）

前置条件核验：追认 13 项（2e27873）✅ + E2E 门全绿（76affc7）✅ + 清场（/tmp/mmrs-* 归零、真实 home 甄别复核——`profiles/node_modules` 为宿主常态、workspace.json "e2e" 命中为 session UUID 子串、desktop profile 无本地包残留）✅。

| 步骤 | 结果 | 证据 |
| --- | --- | --- |
| main fast-forward 推送 | ✅ | bdd15bd→76affc7，21 笔逐笔保留（禁 squash），`git push origin main` 无 force |
| tag v0.0.4 | ✅ | annotated tag 打于 f091677（D10b 裁定：tag 锚 release 提交，其后 8 笔均为治理文书零代码差异） |
| release.yml OIDC | ✅ | run 50502187280：test→pack→preflight（白名单门）→GitHub Release→npm publish 全绿；log 末行 `+ dsh-mm-resilience@0.0.4` |
| 三验① npm 版本 | ✅ | `npm view dsh-mm-resilience@0.0.4 version --registry https://registry.npmjs.org` = 0.0.4（registry 索引传播约 5 分钟后上线）；engines.dsh `>=0.2.0-rc.1 <0.4.0` + peer dsh-llm 同 range 在元数据正确呈现 |
| 三验② shasum | ✅ | registry `dist.shasum = 739d2a3d7e492422c03267516d73dc453ccaf690` == GitHub Release 下载 tarball 本地 shasum 完全一致；`dist.integrity` 与 CI pack/publish 双步日志 integrity 锚一致 |
| 三验③ GitHub Release | ✅ | v0.0.4 非草稿在档，含 tarball 资产；body 为自动 changelog 对比链接（正式变更记录在 CHANGELOG.md） |
| CI 首跑（裁定 #5 ci.yml） | ✅ | run 50502184628：Install→Typecheck→Test 全绿（main 首推即跑） |

发布后清尾：/tmp 下载的验证 tarball 已删。watchlist 新增：release.yml 平台注记 Node.js 20 actions 弃用警告（actions/checkout@v4 等被强制 Node 24 运行——GitHub 平台面，非本仓代码，下次 workflow 维护批顺手升级 action 版本即可）。

条件发布批准条件（用户指令「web 测试端口实测验证没问题后，再发布」）**已满足** → 清场 → 发布链。
