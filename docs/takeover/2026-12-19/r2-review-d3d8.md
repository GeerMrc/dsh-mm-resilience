# R2 审核报告 — D3–D8 六提交合审 + 整改终态门四步

- 审核人：独立审核 Agent（R2，全新上下文，未参与任何执行）
- 日期：2026-12-19
- 对象：dsh-mm-resilience `fix/host-0.3-adaptation`，提交 1daf2aa（D3）/ 576731e（D4）/ 8a91e10（档案）/ c720e40（D5）/ 2552f2b（D6）/ 9988992（D7）/ db80520（D8）
- 判据正本：task-brief-D3…D8.md；执行自述：tb-exec-log.md 各节；裁定默认值与白名单伴生行：ruling-record.md
- D1+D2 已过 R1 门（r1-review-d1d2.md 在档），不重审
- 环境：nvm node v22.23.2 + 宿主内嵌 pnpm（自切 v10.11.0），按 ta2-test-baseline.md 配方；本审核未改任何仓内既有文件（红路实验均备份回拷并以 `git diff` 验证零残留；本报告为新增审核产出文件）
- **总判定：通过，整改终态门达成**（四步全绿；A 面六任务零驳回；退回项无）

## A. 逐任务验收复核

### A1 D3（1daf2aa）— 通过

**终态直读（package.json）**：peer `@deepseek-ai/dsh-llm` = `>=0.2.0-rc.1 <0.4.0`；`engines.dsh` = 同 range（双声明逐字符相同，node 键 `>=22.19` 保留）；devDeps = cordis `4.1.0` + dsh-llm/primitives/settings 三包 `0.3.0-rc.1`，`dsh-client-store` 整行移除；pretest 路径 → `node_modules/…/primitives/src/client/settings-form/form-model.ts`（0.3.0-rc.1 布局）+ 第二输入 `tests/stubs/dsh-client-store.d.ts`。plugin-page 双卡兼容句在位（zh:19 / en:19，双 0.x 标记规范合式）。

**semver 双值断言复跑（本审核独立复现）**：temp 目录装 semver@7（npmmirror），nvm node v22.23.2：

```
range: >=0.2.0-rc.1 <0.4.0
satisfies 0.3.0-rc.1 (includePrerelease:true) = true
satisfies 0.3.0    (includePrerelease:true) = true
R2 ASSERTION PASSED: both values match
```

**深核·伴生 stub 对照官方两线源码**（对照 `git -C /Volumes/IPFSJK/Zcode/deepseek-harness show dsh-v0.3.0-rc.1:packages/client/store/src/client/{index,contract}.ts` 与 `dsh-v0.2.2-rc.5:packages/client/store/src/index.ts`）：

1. **必要性成立**：官方 form-model（primitives 0.3.0-rc.1 tarball `src/client/settings-form/form-model.ts:16`）以值导入 `createSnapshotStore`，`:226 bind()` 实调用——两线同构（0.2 线 `createSnapshotStore` 同签名同 sync 默认）。本审核不带 stub 直接编译官方源复现 `error TS2307: Cannot find module '@deepseek-ai/dsh-client-store'`——F2「零消费」grep 面确未覆盖 pretest 传递链，stub 伴生是必需件非装饰件。
2. **d.ts 契约镜像忠实**：`ObservableSnapshot`（getSnapshot/subscribe→退订器）、`SnapshotStore extends ObservableSnapshot`（update/set）、`createSnapshotStore<T>(init, opts?: { flush?: 'raf'|'sync'; persist?: { name: string } })` 逐字段与官方 contract.ts/client index.ts 对上。
3. **js 语义忠实（sync-flush 路径）**：官方默认 flush 'sync' = `set` 走 `api.setState(devFreeze(next), true)`（zustand replace=true，同步通知）、`subscribe` 返回退订器；stub 的 set/subscribe/getSnapshot 与此一致。**消费面实读恰为三成员**：form-model bind 仅 `store.set(project())`；插件 client 侧 `:300 useSyncExternalStore(store.subscribe, store.getSnapshot)`、`:503 model.bind(...)`——`update`/persist/raf 均无消费，stub 不提供是忠实子集而非缺件。
4. **产物零污染**：带 stub 输入的 pretest 产物 `.compiled/form-model.js` 与官方源单独直出 **byte-identical**（本审核 diff 实证）——d.ts 只补类型不进产物。
5. **lockfile 出清兑现**：`dsh-client-store`/`zustand`/`immer`/`use-sync-`external-store`/`react@` 在新 lockfile grep 0 命中；imports 面 cordis/dsh-llm 并入 devDependencies 段（pnpm 同名 peer+devDep 去重记录，发布面 peer 双声明不受影响——tarball 实包验证，见 C 步2）。
6. 白名单伴生行见 B8 裁定（确认）。

小记（非缺陷）：tb-exec-log D3 记 pack「17 文件」，为 D5 加 `client/host-globals.d.ts` 前的时点计数；终态 tarball 18 文件。

### A2 D4（576731e）— 通过

三链复验（本审核独立复跑）：① 旧裸 kind `grep -rn "mm-image-archive" src/ client/ tests/ | grep -v 新前缀` → 零命中（新 kind 命中分布 blocks.js×2 / integration×3 / blocks.test×1 / entry.test×4，与执行日志一致）；② `grep -rn "} catch {" src/ client/` → 零命中；③ 动态 import `name export: dsh-mm-resilience`。diff 逐 hunk 过目：4 处空 catch 全部 `(error)` 绑定 + 吞错理由注释，无新增日志路径；kind 改名单点 + JSDoc 同步；name export 一行。

**docs 残留边界评估——合理**：`git grep -l "mm-image-archive"` 余 7 个 tracked 文件：CHANGELOG.md:47（位于 `## 0.0.1（2026-11-17 – 2026-11-23）` 历史段内，描述 0.0.1 当时实际发布的机制——改写即伪造已发布版本的行为记录；迁移说明按任务书归 D10 条目）+ docs/takeover/ 六件与 docs/upgrade/ 一件（点时审计/裁定/破坏面分析记录，D4 执行时未入库，8a91e10 档案提交将其冻结入库——冻结档案不改写，与 DSH「Archived notes are frozen」纪律一致）。产品与在版文档面（src/client/tests + patterns/design-decisions/fault-report/technical-report + plugin-page 双卡 + README）旧裸值零残留。产品面 vs 记录面的区分成立。

### A3 D5（c720e40）— 通过（附披露性偏差记录，见下表；无功能行为变更）

**声明面核验**：tsconfig.json 与任务书逐项一致（allowJs+checkJs+noEmit+strict+target/lib es2023+module/moduleResolution nodenext+skipLibCheck+types:["node"]，include 罩 src/client/tests）；全仓 **零** `@ts-expect-error`/`@ts-ignore`/`@ts-nocheck`；devDeps 补 `@types/node ^22.20.8`、scripts 增 `typecheck`；`--loader` → `--import` 双文件迁移（stub-css-hooks.mjs 承载 resolve 钩子，策略函数逐字保留——本审核 diff 对照确认仅移位零改动）；pretest `--ignoreConfig`（TS7 旗标）有据。

**深核·diff 逐文件过目结论**：src/ 7 文件 + client/index.js + 测试 12 文件全部过目。「只加注释与 @type、代码行不变」**字面不成立**——存在一批 checkJs narrowing 驱动的等价改写（把此前 any 值收窄到可判型所必需的惯用形）。逐处语义裁定如下（全表）：

| # | 位置 | 改写 | 语义裁定 |
| --- | --- | --- | --- |
| 1 | blocks.js `isLiveImageBlock`/`collectLiveImageRefs` | 候选变量 + `@type` cast + attachment 提取 | 等价（真值表不变） |
| 2 | config.js `materializeConfig` | `handle` 提取 + `typeof handle?.get === 'function'` | 等价（三分支真值表逐行核对） |
| 3 | config.js 同上 | 前置 `typeof unwrapped !== 'number' \|\|` | 观测等价：三个 isValid 谓词均以 `Number.isInteger` 开头，非数输入新旧同走 warn+默认分支、同消息 |
| 4 | describe.js `describeImages` | `resolvedRoute` 绑定后传入 | 等价（null 检查后的绑定收窄） |
| 5 | egress.js | 显式 `session === null \|\| undefined` 前置守卫、`data` 提取、`append.call(session, …)` | 等价（原路径从未到达 session.eventAt 于 hasApi=false 时；append.call 同 this 同参） |
| 6 | handover.js ×6、index.js ×3、client/index.js ×1 | `error?.message ?? error` → `error instanceof Error ? error.message : error` | 边缘差异：非 Error 且带 message 的抛出物，warn 文本由 `.message` 变为对象串化——warn 文案面边缘项，宿主/夹具错误均为 Error，功能零影响 |
| 7 | index.js `egressStateOf` | 前置 null/undefined → 一次性 `createEgressState()` | 边缘改善：旧代码 session-less 时 `WeakMap.set` 抛 TypeError 被 try/catch 吞为 'egress pass skipped' warn；新代码走 no-surface 降级路径（同样跳过 egress、warn 形态不同）。不可达于正常宿主（pre-step 恒带 session），方向为修复潜在缺陷 |
| 8 | tool.js `resolveSurfaceRef`/`execute` | `derive` 提取、`block.attachment ?? null`、`requestHeader()` → `requestHeader?.()` | 等价 + 边缘容差：session 存在而 requestHeader 方法缺失时旧码抛 TypeError、新码回退 agent.options——真实宿主 Session 恒有 requestHeader，不可达 |
| 9 | client/index.js | `UI_KEYS` 提取、require 面 `@type {any}` cast | 等价 |

**测试面**：以 `@param` 标注为主；配套的 narrowing 前置守卫（`assert.ok(x, msg)` 后取属性、`?.` 取值）**不弱化断言强度**（多数为加强：缺失时从 TypeError 变为等值断言失败，仍红）。两处声明过的断言配套改动核其语义等价性：① client.test.js fixture 增 `writable: true`——`fanOutPixelBudget` 全路径不读 `writable`（实读 status/providers/mutate），该键对断言零影响，纯 fixture-型补全；② integration.test.js `typeof surfaceOp === 'object'` 守卫——surfaceOp 为插件自产字面量永非 null，等价；`n !== startSeq` 提取等价。

**结论**：全部改写在可达输入上观测等价；三类边缘 delta（#6 warn 文案、#7 session-less 降级、#8 缺方法容差）均不可达于良构宿主/夹具，且 #7 方向为修复。**偏差记录**：tb-exec-log D5 节将改动类自述为「JSDoc 标注」，未披露 narrowing 改写惯用形的存在——本报告此表即为补披露（记录性偏差，非产品缺陷，不构成驳回）。另记：执行日志「src/ 八文件」实为 7 文件（stat 口径），计数口误。

**验收复跑**：typecheck exit 0、test 104/104（C 步3）、ExperimentalWarning 0（grep -ic = 0）。

### A4 D6（2552f2b）— 通过

**用例体精读（防空转）**：五用例逐条实断言——① 信封块级：行锚定 `/^- insert:…/m` 形状 + `insertName()` 提取值 `== pkg.name`（绑定比较非字面量；`(?:^|\n)` 行首锚 + `$` 保持输入末尾语义，两处正则加固有据）；② disabled 通用形态：列 0 行块解析，`disabled: true` 的 id 必匹配 `/^ui-settings-/`（当前零行为 vacuous-by-design，本审核合成验证：`ui-settings-foo` 过、`official-runtime` 拒、insert 信封块正确跳过——「未来加行即生效」成立）；③ 三腿第三腿：client `__ModuleLoader__.load({ id: … })` 字面量 `== pkg.name`，经 ① 的 `insertName() === pkg.name` 传递闭合三腿；④ files 白名单四条目实断言；⑤ engines.dsh 存在且 `==` dsh-llm peer range（D3 双声明防漂移锁，直读 package.json 均为 `>=0.2.0-rc.1 <0.4.0`）。零 vitest import（node:test + assert/strict）。与 contract.test.js 差异面合并表逐行核实，无重复立例。

**红路自证复做（本审核独立执行）**：备份 cordis.patch.yml → `sed -i '' 's/^- insert:/# - insert:/'` → `node --test tests/contract-patch.test.js`：**5 用例 1 红**（`not ok 1` 信封用例，正则报 `/^- insert:…/m` 不匹配，与执行日志红证同形）→ 备份回拷 → `git diff --stat cordis.patch.yml` 空 + `git status --short` 空——**零残留**。复跑 5/5 绿。

### A5 D7（9988992）— 通过

- **ci.yml**：on push/PR main；permissions contents:read；步序 checkout@v4（persist-credentials:false 硬化）→ pnpm/action-setup@v4（读 packageManager pnpm@10.11.0）→ setup-node@v4（node 22 + pnpm cache + registry-url）→ `pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test`——与任务书六步枚举逐项对上（模板 build/typecheck:client/matrix 按纯 JS 仓形态裁去有据）。
- **release.yml 插入位**：`npm pack` 之后、`gh release create` **之前**——先于一切副作用（GitHub Release 与 npm publish 均在后），合「最强位」；tag 触发链/OIDC/npm@11 步零触碰。触发器零重叠（ci = push/PR main；release = tags v*；PyYAML safe_load 双文件过，trigger 实读确认）。
- **preflight 复跑（本审核）**：`mkdir -p dist-artifacts && npm pack --pack-destination dist-artifacts`（18 files，dsh-mm-resilience-0.0.3.tgz）→ `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` → **exit 0**，`release pre-flight: tarball ok`。tarball 清单实读：locale/{en,zh}.json + plugin-page 双卡在列，docs/takeover、docs/upgrade 零泄漏，src 7 + client 2 + cordis.patch.yml + README/CHANGELOG/LICENSE/package.json。
- **allowlist 安全面（读 scanPlaceholders 实现）**：命中组 `m[0]` 须整组匹配 `/^<route>$/`、`/^<p>$/`、`/^<id>$/` 才豁免——锚定精确字面量，`<routes>`、`<route id>`、`<your id>` 等任何更宽组不豁免；CHANGELOG 的 TOKEN_LITERALS 豁免按组（V9-24 设计）限 12 枚模板 token，README/locale 中 `<plugin-id>` 类真占位仍报。三字面量与真占位符同名的概率可忽略且已在执行日志披露为 known-limit。**结论：无放过面**。
- **tgz 出库**：`git ls-files '*.tgz'` 输出空；.gitignore 含 `*.tgz` + `dist-artifacts/`；盘上两历史 tgz 保留未删（ignored 不入库）。

### A6 D8（db80520）— 通过

修正句抽 4 句对锚（超抽 1 句）：①「版本线 v0.0.3」↔ package.json:3 `0.0.3` + tag v0.0.3（2026-11-23）；②「npm latest 0.0.3」↔ `npm view dsh-mm-resilience --registry https://registry.npmjs.org` → `dist-tags.latest = 0.0.3`（versions 含 0.0.1）；③「推 v* tag → release.yml（test → pack → preflight 白名单门 → GitHub Release → npm publish）」↔ release.yml steps 实读逐环对上（install→test→pack→preflight→gh release create→publish，OIDC id-token:write 无 NPM_TOKEN）；④「0.0.1（2026-11-17 – 2026-11-23）」↔ tag v0.0.1 日期 2026-11-23 + npm versions 实含 0.0.1 + 段内子条目日期跨度。remote URL、phase 归档文件实存、CHANGELOG 0.0.3「首个全链路 OIDC」原句均核。

grep 零残留复验：`grep -rn "全本地\|零远端\|未发布" README.md CHANGELOG.md docs/plugin-page.{zh,en}.md` → 0 命中。yaml 键对账核销复核：README 全部 fence = ascii 图 + 2 个 sh 块，**无 yaml 配置块**，`maxImagePixels` 等三键 README 零命中（历史亦零，`git log -S` 面在执行日志已证）——「无失真可改，核销」成立。

## B. 观察项裁定

### B7 devDep cordis 4.1.0 vs 4.2.0 — **结论：升 4.2.0，列为 D9 前微调项（非阻断；维持 4.1.0 亦不构成驳回）**

理由：① 主目标线（裁定 0a）dsh-v0.3.0-rc.1 宿主 vendored cordis = **4.2.0**、0.2.2-rc.5 线 = 4.1.0（本审核实读两线 `vendor/cordis/package.json`）；② 该 devDep 现仅存两个职责——镜像 peer（diagnose compat 规则）与给 0.3.0-rc.1 client/dsh-llm devDeps 子树解析 peer；本仓源**零 cordis 类型引用**（D5 已以结构化 `HostContext` typedef 取代 `import('@deepseek-ai/cordis').Context`，全仓 grep 仅余一处注释提及），4.1↔4.2 对仓内类型面零差异；③ 升 4.2.0 消除每次 install 的 unmet peer warning（warning 疲劳会淹没真失配），仍在插件自身 peer `>=4.0.1-rc.1 <5` 窗内、发布面零变化；④ 4.2.0 在 npmjs.org 实存（本审核 `npm view` 证）。落地形态：devDep 一行改 `4.2.0` + `pnpm install` 刷 lockfile，D9 开工前同笔提交。

### B8 D3 伴生 stub（白名单追加行）— **确认**

- 必要性复现（TS2307 直证，见 A1-1）；契约镜像逐字段对上（A1-2）；sync-flush 语义与消费面忠实（A1-3）；产物 byte-identical（A1-4）；路径 `tests/stubs/dsh-client-store.{d.ts,js}` + `tests/stub-css-loader.mjs` 重定向段均在 `tests/**` 既有白名单内，ruling-record「白名单伴生追加行」因果与官方源锚记录完整。F2 判据修正（「全仓零消费」→「产品面零消费，测试面以 stub 承接」）合理，出清收益已足额兑现（lockfile 五族 0 命中）。**伴生行成立，裁定 3 终态可追认。**

## C. 整改终态门四步（串行执行，逐步留证）

### 步1 初筛归零 — 过（对账 14 条：8 已修 / 4 有意偏离或挂账有据 / 2 人工面已核实；新 P0/P1/P2 = 0）

`node /Users/aibot/.zcode/skills/dsh-plugin-dev/templates/scripts/legacy-diagnose.mjs --root /Volumes/IPFSJK/Zcode/dsh-mm-resilience`（本机 0.3.0-rc.1 环境）→ exit 1（gap report 非空即非零，工具口径），9 findings 输出存 `/tmp/r2-diagnose-final.json`。与 diagnose-rc1.json 原 14 findings 逐条对账：

| 原 # | 原 finding（severity） | 三态 | 依据 |
| --- | --- | --- | --- |
| 1 | peer 无对应 devDep（P1） | **已修** | 1daf2aa（cordis 4.1.0 + dsh-llm 0.3.0-rc.1 入 devDeps）；复跑消失 |
| 2 | 双参 register（P1） | **已修**（复报为有意保留面） | b143ae4（D1）：0.3 主路径 include；复跑命中 src/tool.js:399 为 0.2 feature-detect 回退分支（`typeof ctx.tools?.include !== 'function'` 守卫 + 0.2.2-rc.5 锚注释），R1 已深核 |
| 3 | devDeps 低于宿主线（P2） | **已修** | 1daf2aa（dsh 族三包 0.3.0-rc.1）；复跑消失 |
| 4 | dsh-client-* 版本混装（P2） | **已修** | 1daf2aa（对齐 0.3.0-rc.1，store 移除）；复跑消失 |
| 5 | client 半部无检查故事（P2→human） | **已修**（形态有意偏离） | c720e40（D5 路B checkJs 罩 client/**）；工具静态探测不到「单 typecheck 脚本即检查面」，降级 human 行属检测器口径 |
| 6 | pretest 编译依赖内部源（P2，复报） | **有意偏离** | 裁定 4 A（保留真模型复现台）+ D3 0.3 布局路径 + stub 伴生；上游布局变化风险已挂账 ruling-record |
| 7 | tgz 入库（P2） | **已修** | 9988992（D7）；复跑消失，`git ls-files '*.tgz'` 空 |
| 8 | 空 catch（P3，复报 :300） | **已修**（规则形态） | 576731e（D4）：`catch (error)` + 理由注释；工具把「仅注释体」catch 仍计 empty 属启发式口径，DSH「空 catch names the error」形态已满足 |
| 9 | 文档语言集不对称（review） | **挂账有据** | zh-only README 记录于 project-profile（部分文档为有意） |
| 10 | locale 文案对账（review） | **人工面已核** | 工具设计永报人工；T-A4/feature-status 判过，D8 复核 README 零失真 |
| 11 | 无 name export（review） | **已修** | 576731e（D4）；复跑消失 |
| 12 | 入口为未构建源（review） | **有意偏离** | raw-source 形态记录于 project-profile |
| 13 | pre-step 注入面（review） | **人工面已核** | 独立 notice 行（blocks.js archiveContextMessage 产独立 user 行，不改用户气泡）；T-A4 审计面 |
| 14 | 无 engines.dsh（review） | **已修** | 1daf2aa（D3）+ 2552f2b（D6 用例⑤锁）；复跑消失 |

**新 findings**：仅 1 条 human 级「当前分支 fix/host-0.3-adaptation 非 main」——审核在整改分支上执行的固有产物，合流 main 属 D9/D10 流程，非缺陷。**新 P0/P1/P2：零**；无 D3 副作用类新报项（compat 组三项消失、无新增迁移/工程项）。

### 步2 补装验证复跑 — 过

- D6：`node --test tests/contract-patch.test.js` → `# tests 5 / # pass 5 / # fail 0`。
- D7：`mkdir -p dist-artifacts && npm pack --pack-destination dist-artifacts`（18 files，0.0.3.tgz）→ `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` → **exit 0**（`release pre-flight: tarball ok`）；tarball 白名单面实读（双卡/locale 在列、治理文档零泄漏）；`git ls-files '*.tgz'` 空；dist-artifacts 验后清理，`.gitignore` 双键（`*.tgz`、`dist-artifacts/`）在位。
- ci.yml 本地等效序：`pnpm install --frozen-lockfile` → `Already up to date`（exit 0）→ typecheck/test 见步3。

### 步3 门序 — 过（build：不适用）

- `pnpm typecheck` → **exit 0**（tsc --noEmit，checkJs strict，零豁免）。
- `pnpm test` → **104/104**（`# tests 104 / # pass 104 / # fail 0`，duration 206ms，pretest tsc 先行通过；计数链：83 基线 → D1 +14 → D2 +2 → D5 ±0 → D6 +5）。
- `grep -ic experimentalwarning` 测试全输出 = **0**（--import 迁移兑现）。
- build 步：**不适用——无构建链，原文 client**（纯 JS 仓，src 原样发布、client/index.js 原文搭载，package.json 无 build script；client 检查面由 typecheck checkJs 罩）。
- 环境：nvm node v22.23.2 + 宿主内嵌 pnpm 自切 v10.11.0（ta2 配方）。

### 步4 工作树干净 + lockfile — 过

- `git status --short` → **空**（含红路实验与 pack 验证后复检；审核全程未改任何既有仓内文件）。
- `git ls-files pnpm-lock.yaml` → 在库；`pnpm install --frozen-lockfile` → `Already up to date`；`pnpm install --frozen-lockfile --lockfile-only` → exit 0，输出无失同步段——**lockfile 与 package.json 同步**。

## 总判定

**通过，整改终态门达成。** 退回项：无。

- 技术债与移交：① B7 cordis devDep 升 4.2.0（D9 前微调，一行 + lockfile，非阻断）；② D10 面：CHANGELOG kind 迁移说明与 0.0.4 条目、README「版本线 v0.0.3」时效句随版本门同笔更新、ruling-record「整改终态达成」占位行回填（本报告四步证据即回填素材；该行为既有仓内文件，本审核依禁改纪律未动）；③ D5 narrowing 改写披露偏差以本报告 A3 表为正记录；④ known-limits 三条在档（disabled 规则列 0 行块 / allowlist 三字面量 / pretest 上游布局耦合）。
- 下一步：交 D9（沙箱双 profile 冒烟 + 0.3.x 实装准入验证），B7 微调项随 D9 开工前落地。
