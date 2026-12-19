# ⑥ 接管审核报告（阶段 5 汇总）— dsh-mm-resilience 接管 2026-12-19

- 对象仓 / 审核日：`/Volumes/IPFSJK/Zcode/dsh-mm-resilience`（HEAD `bdd15bd` = tag `v0.0.3`；npm latest `0.0.3`；三方版本线对齐）/ 2026-12-19
- 执行 Agent：接管编排会话——T-A1（初筛双跑 + 概况②）、T-A2（clone 规程测试基线）、T-A3（断代面扫描，正本 `docs/upgrade/2026-12-19-breakage.md`）、T-A4（机械证据 + 读码，③④⑤ 阶段产出）
- 汇总 Agent：T-A5（本报告；只读聚合输入，除本文件外未改动任何文件）
- 审核 Agent：待 T-A6 独立交叉验证（见「交叉验证结论」）

## ②–⑤ 清单计数

- 概况事实 **12** 条（② 表体实读，L5–L16）
- 功能 **23** 行（③ 表体数据行实读 L12–L34，全部「已实现」且有判定物；另含 README/plugin-page 对账结论两节。任务简报口径 24 行，表体实读 23——差 1 不在 ③ 表体，以实读为准）
- 缺口 **P0 0 / P1 2 / P2 6 / P3 4 / review 4**，合计 **16** 行（CG-01–CG-16，④ 逐行终态实读；`grep` 机械复核同数）
- 风险 **8** 条（R1–R8：高×2 / 中×4 / 低×2）
- 断代需修 **3** 项（breakage §四需修清单：P1×1 + P2×2；映射 ④ CG-02 / CG-03 / CG-04+CG-01+CG-05+CG-06+CG-07 声明面簇）
- **计数口径注记（P2/review 一项之差）**：④ CG-08 行内注「初筛 engineering P2『原文 client 无标准脚本』经人工复核降为 review 并入本行，不重复计」。按 ④ 表行终态点数（CG-08 记 P2、降级项不另立行）得 P2×6 / review×4；若将降级项计作独立 review 条则 P2×5 / review×5。两口径合计均 16，本报告以 ④ 表行终态为准。
- 初筛 findings 14 条（P0 0 / P1 2 / P2 5 / P3 1 / review 6；0.3.0-rc.1 与 0.3.0-rc.4 双跑 diff 零差异，`diagnose-rc1.json` / `diagnose-rc4.json` 在档）→ ④ 16 行映射：8 行承接初筛开放项（CG-07 并初筛 2 条）＋ 8 行人工新增（CG-03/04/08/11/12/14/15/16）＋ 初筛 4 条 review 已核销闭环（语言集合不对称、locale 对账、unbuilt source 入口、agent/pre-step 注入污染）＋ 1 条 P2 降级并入 CG-08。
- 基线与机械面摘录（②/ta2/ta4）：测试基线 **83/83** 全绿可复现（干净 clone + frozen-lockfile，归因三分全「无」；ta2 规程 = nvm node v22.23.2 + 宿主内嵌 pnpm.cjs）；密钥全历史 171 blobs **零命中**；>5MB 大文件**零命中**；tag↔npm 差集仅 `0.0.0-stage` 一条（占位首发设计内，已核实记录，不构成缺口）；patch 双契约三断言全过（insert 信封 / disabled 仅 ui-settings-* 空列表 / 三腿 id 一致）；npm owner 唯一 = **maricgeer**（身份核验通过，版本线归属本方）。

## Top 阻塞（P0 0；P1×2 + 断代/准入/回归面）

1. **P1 · CG-02 register 双参静默失效**：`ctx.tools.register(toolDefinition, { when })`（src/index.js:53）在 0.3 线第二参被 JS 静默忽略——when 路由门控丢失，`mm_view_image` 对所有路由（含非多模态）可见；execute 严格路由门（src/tool.js:81-89）拦下后模型收报错。加载/激活照常，属比崩溃更隐蔽的破损形态。修法：迁移 `AgentToolRegistry` + `set(agent, names)` 四挂点；**验收必含非多模态路由负面用例**（R1）。
2. **P1 · CG-01 peers 无 devDeps 副本**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-llm` 在 peerDependencies 而 devDependencies 无对应行——typecheck 对目标线无实锚。修法须与 CG-02/CG-04 同 PR：cordis 钉 lockfile 现值 4.1.0、dsh-llm 钉目标线 `0.3.0-rc.1`。
3. **跨线断代需修 3 项（概述，独立节见下）**：P1 register 迁移；P2 listBundles 双形态 fallback；P2 声明面（peer 上界放宽 `<0.4` **须在 P1 修复并沙箱验证后**、engines.dsh 双声明、devDeps 三件统一升 0.3.0-rc.1 线、pretest 路径迁移）。当前 peer `<0.3.0` 对 0.3.x profile 拒装是设计内保护；R6：DSH 0.3.0 stable 发布当日拒装面扩大（形态 B·显式区间到期型）——P1 修复后尽快发适配版 0.0.4。
4. **R2 · listBundles 双线 fallback 风险**：T-A3 建议的单形态 `listBundles({})` 会反向破 0.2.x 线——0.2.2-rc.5 Client 网关同为声明形参严格校验（`gateway/src/client/index.ts:508-515`）且该线为零参签名，`({})` 将抛「expected 0 argument(s), got 1」被既有 try/catch 吞为 warn → 桌面禁用交还通道在 0.2.x 宿主反向失效。修法必须双形态；验收须 0.2.2-rc.5 与 0.3.x 双 profile 禁用/启用冒烟；动手前先补核 0.2 线 listBundles descriptor 是否声明 cancellation 形参。

## 交叉验证结论

- **通过（2026-12-19，T-A6 独立交叉验证 Agent，全新上下文）**：无遗漏 / 无曲解 / 无擅自升降级三核对全过——初筛 14 findings 去处核平（8 行承接 + 4 review 核销 + 1 P2 降级并入 CG-08 = 14）；三项关键判定源码抽查（两 tag 直读）全部属实（register 签名 / listBundles 双线形参 / form-model 布局迁移）；三项降级/核销操作各有正本条款支撑。**清单外新增 5 条**（F1 空 catch 另有 3 处→并入 CG-10；F2 `dsh-client-store` 死钉应出清而非随升→修正 CG-07 修法；F3 `node --loader` 弃用面→并入 CG-08 同批；F4 CHANGELOG「0.0.1 未发布」过期标题→并入 CG-14；F5 卡片挂载 console.info→观察项）；裁定项 6/7 为汇总层新增、④ 欠账已注明无需退回。验证报告全文：`ta6-cross-validation.md`（同目录）。

## 待用户裁定项

**背景裁定（已预裁，2026-12-19 执行计划批准时落定）——跨线态必含的「目标宿主」三选 = A 适配新线（0.3 线）**：engines.dsh + peer 双声明抬上界 `<0.4.0`，下界保留 `0.2.0-rc.1` 双线兼容；本批范围 = **适配 + 标准化治理**，版本 patch **0.0.4**；功能增强（含 CG-16② 的 locale 切 prompt 可选增强等）列新能力段另批走 SPEC 门。下表为范围内待落章项与 review 级缺口处置（裁定项 11 条）。

| # | 裁定项 | 选项 A | 选项 B | 默认建议 | 用户结论 |
| --- | --- | --- | --- | --- | --- |
| 1 | CG-12 source kind 改名：注入行 `source: { kind: 'mm-image-archive', form: 'notice' }`（src/blocks.js:99）前缀未锚定完整插件身份，另一 `mm-*` 插件可撞名，命名空间防撞未完全达成 | 随 0.3 适配 PR 改名 `mm-resilience-image-archive`（或类型化推荐 `mm-resilience/archive`）。R8 影响计入选项说明：改名后历史会话日志与新行**两族 kind 标签并存**——渲染面均折叠行、未知 kind fall through，无功能破损，仅 producer 标签不一致；改名越晚历史行扩散面越大；CHANGELOG 记迁移说明 | 落 ADR 记录有意偏离（`mm-` 家族前缀；注：patterns.md P1 自证「命名空间化」属自我口径，非正本口径） | **A**（随适配 PR 改名，同版本扩散面最小） | |
| 2 | CG-16 host 侧中文硬编码文案三簇：① 工具描述/错误（src/tool.js:16-25、:78-93、:133-134）② DESCRIBE_PROMPT（src/describe.js:22-23）③ 归档行格式（src/blocks.js:92，注入 transcript 的持久化原文串） | 逐簇 locale 化改造（③ 机制上不可后补——注入行为持久化原文串、历史行不重本地化，只能注入前定语；② 可选增强 = host 读设置 ns `locale.preference` 按会话语言切 prompt，缺省=浏览器不可判须明示降级；① 需自建工具面语言机制，宿主对工具 description 无 locale 解析） | 三簇**记录接受并披露**（① 与 DSH 官方工具中文描述同态；② 语言选择属「注入时定语」决策，钉中文与归档行/设置卡 zh-first 链一致；③ 机制不可后补；已知限制 = en 界面用户看到的归档行/工具输出为中文，plugin-page.en 已部分缓解）——④ 判级建议同向 | **B**（记录接受 + 披露；② 的 locale 切 prompt 增强列新能力段另批） | |
| 3 | CG-09 构建产物入库：两个历史 tarball（`dsh-mm-resilience-0.0.1.tgz`、`-0.0.2.tgz`）提交在仓（ta4 机械证据实锚；ta4 已注「处置待裁定：出库」） | 出库：`git rm --cached` 两件 + `.gitignore` 加 `*.tgz`（git 历史仍可追溯，仅工作树与未来 clone 出库） | 维持现状（历史发布残留留仓） | **A**（出库——legacy-audit git 仓健康面「版本追踪物」口径明确） | |
| 4 | pretest 修法（CG-06/R3）：pretest 编译 `node_modules/@deepseek-ai/dsh-client-ui-primitives/src/settings-form/form-model.ts`，devDep 升 0.3.x 后旧路径不存在（迁至 `src/client/settings-form/`）；测试链对依赖内部布局的耦合是留是断（legacy-audit fix 二选一口径） | 改路径 `src/client/settings-form/form-model.ts`，随 CG-07 devDep 升级**同 PR 原子提交**；保留「真官方模型复现台」对新版的持续对账价值；repro 断言若红按 0.3.x 官方实际行为更新断言并在 PR 说明（R3） | vendor form-model 进仓 `tests/`（脱耦合、不再受上游布局迁移影响，但失去真模型复现台对新版的持续对账价值） | **A**（改路径同 PR——④ CG-06 建议修法倾向前者） | |
| 5 | ci.yml 补装（CG-11，P3 / R7）：仓无 push/PR CI 回归门（仅 tag 触发 release.yml）；适配期多轮修改唯一回归门是本地 `pnpm test`，漏跑即裸提交 | 补装：install --frozen-lockfile → typecheck（CG-08 落地后加入门序）→ test；runner node 22（仓 engines ≥22.19；release.yml setup-node 22 同型） | 不装（维持本地纪律：适配 PR 每改动跑 `pnpm test` + `pnpm typecheck`） | **A**（补装，整改段尽早——legacy-audit §2 两档都装；既有 workflow 审计已过，无双管线冲突） | |
| 6 | release-preflight.mjs 补装（dsh-plugin-dev 模板标准件面，④ 未单列缺口）：发布前置机械断言脚本本仓未装；现状 release.yml 门序（install→test→pack→release→publish）已经 ④ 人工核销 #5 审计合规，v0.0.3 OIDC 全链路实证成功一次 | 补装并接进 release.yml（tag 发布前机械断言门） | 不补（依赖人工审计结论 + 既有门序） | **A**（低成本机械门，随标准化治理批落） | |
| 7 | 契约测试补装形态（模板必装 3 件之一；前提差异：模板契约套件预设 bootstrap vitest，本仓已有 11 件 83 用例 node:test 栈且 contract.test.js 两用例已锁 locale meta 契约面） | node:test 剥壳三断言：把模板 package-meta 契约断言剥壳为 node:test 用例并入现有套件（零新测试栈） | vitest 嫁接双套 `test:dpd`（引入第二测试栈，模板形态原样）。如倾向「不补装（现有 contract.test.js 已覆盖本仓契约面）」为第三形态，请在结论栏注明 | **A**（node:test 剥壳——不为 3 断言 bootstrap vitest 双栈，与仓现状栈一致） | |
| 8 | CG-14/15 README/CHANGELOG 事实句修正（P3）：README.md:77「v0.0.1，全本地，零远端；升版与发布须经人工定夺」与实际三仓状态相悖（0.0.3 + GitHub 远端 + npm latest + OIDC 自动发布在跑；CHANGELOG.md:5 头部同簇过期句）；README.md:73 阶段指针滞后（2026-11-18 vs CHANGELOG 0.0.3 = 2026-11-23）。功能声明句失真 0 项（③ 已逐条对账） | 修正：README 版本纪律段更新为现行状态（版本、远端、OIDC 自动发布、升版走 versioning 纪律）；CHANGELOG 头部句同步；阶段指针更新或删「当前」字样改历史归档列表 | 不改（挂账文档债随下批） | **A**（P3 小修随标准化批） | |
| 9 | CG-10 空 catch 补 err 名（P3）：src/tool.js:105-107 `} catch {` 未绑定错误对象（有理由注释但无 error 名，初筛 P3 + ④ 人工判定需补） | 随批小修：`} catch (error) {`，注释保留并补一句吞错理由（describe 为尽力通道，像素仍随结果附带），可顺带 `console.debug` 观测 | 挂账（P3 不阻断，不随本批） | **A**（一行改动随适配 PR） | |
| 10 | peer 下界保留确认（CG-04/CG-05 收口；背景裁定已倾向，此处正式落章）：上界 `<0.4.0` + engines.dsh 双声明已预裁，待确认下界 | 保留双线：peer `>=0.2.0-rc.1 <0.4.0`（CG-03 修法已按双线设计 = 双尝试 fallback；R2 验收口径 = 0.2.2-rc.5 与 0.3.x 双 profile 冒烟；CG-05 engines.dsh 同 range 双声明同笔落，prerelease 参与规则收进 engines 面） | 抬下界至 0.3 线（放弃 0.2.x 在装用户平滑升级；listBundles 可简化为单形态 `({})`，R2 双 profile 验收可减半） | **A**（保留双线——与已预裁口径及 R2 修法一致） | |
| 11 | CG-13 function 形态缺 `name` named export：plugin-contract §1 function 形态 named export 集含 `name`；现状 bundle 行承载身份、生产可跑（初筛 review） | 补齐：`export const name = 'dsh-mm-resilience'`（一行） | 记录有意偏离（profile 已记入口形态） | **A**（低成本补齐契约完整） | |

初筛 review 级已闭环项（非待裁定，供 T-A6 对账）：语言集合不对称（README zh-only 属有意，profile 已记，可选补 en README 不阻断）；locale copy 对账（DOC-1 核销——③ 双语声明句全有判定物、失真 0）；unbundled source 入口（合法形态，profile「入口与形态」行已记，记录即闭环）；agent/pre-step 注入污染（人工核销 #1：独立 notice 消息、零改写用户内容，合规）。

## 断代面（跨线态 · 目标宿主 A 适配 0.3 线）

正本：`docs/upgrade/2026-12-19-breakage.md`（区间 v0.2.3-alpha.1 → v0.3.0-rc.2 的 83 条 upgrade-guide 条目逐行核对 + 必核项 1–8 tag 锚源码引证 + 补充发现 D1–D3；rc.3/rc.4 无插件面断代声明）。

### 需修 3 项

| 优先级 | 项 | 位置 | 修法与验收 |
| --- | --- | --- | --- |
| P1 | 双参 `ctx.tools.register(def, { when })` 的 when 门控静默失效（tool-registry-roots，v0.2.3-alpha.2）→ 迁移 `AgentToolRegistry` + `set(agent, names)` | src/index.js:53、src/tool.js:150-156 | `ctx.tools.include()` 引入注册表，在 `agent/created`、条件输入事件、`agent-preset/selected`、加载时对 `ctx.agents.list()` 逐 agent `set`；execute 内严格路由门（src/tool.js:81-89）保留为第二道闸；**验收必含非多模态路由负面用例** + 多模态正面用例 + tool.test.js when/execute 全组回归绿（R1） |
| P2 | `pluginManager.listBundles()` 无参调用在 0.3.x 同步抛错（D1，未声明断代，首现 dsh-v0.3.0-alpha.1）→ **必须双形态**：0.2.x 零参与 0.3.x 单参两线都过（T-A4 反向发现：0.2.2-rc.5 网关同为严格校验且零参签名，单形态 `listBundles({})` 会反向抛「expected 0 argument(s), got 1」→ 桌面禁用交还通道在 0.2.x 反向失效） | client/index.js:306 | 双尝试 fallback（先 `listBundles({})` 捕 arity 错再 `listBundles()`，均在既有 try/catch 内）或宿主版本门分支；动手前补核 0.2 线 listBundles descriptor 是否声明 cancellation 形参；**验收须 0.2.2-rc.5 与 0.3.x 双 profile 禁用/启用冒烟**（禁用后 pi-ai 路由覆盖行交还、再启用补回；控制台无 arity warn）（R2） |
| P2 | 声明面：peer 上界 + engines.dsh + devDeps + pretest 路径（D3 / D2 + CG-04/05/01/07/06） | package.json:44（peer）/ :14-16（engines）/ :46-51（devDeps）/ :36（pretest） | **P1 修复并沙箱验证后**放宽 peer 为 `>=0.2.0-rc.1 <0.4.0`（修复前不放宽——防 when 静默失效版本进 0.3.x profile）；engines.dsh 同 range 双声明（CG-05，随裁定项 10 落章）；devDeps 补 peers 副本（cordis 钉 4.1.0、dsh-llm 钉 0.3.0-rc.1，CG-01）+ dsh-client-* 三件统一升 0.3.0-rc.1 线消混用（CG-07）；pretest 路径改 `src/client/settings-form/form-model.ts` 与 devDep 升级同 PR（CG-06，裁定项 4）；全量 `pnpm test` 复绿 |

### 命中不改（以 breakage.md 为准：83 条中 1 条需修、3 条命中不修、79 条不命中；任务简报列 2 项大类，node-engines 为第三条命中不修）

- **classic-script 保留**（client-packages-dynamic-plugins 命中·运行时不修 / 必核项 3）：0.3.0-rc.1 仍完整支持无构建 classic-script factory——`window.__ModuleLoader__.load({ id, factory })` 为 `ClientBundleRegistration` 最小合法子集，`dsh.client` 四键声明解析不变；浏览器侧六导出经模块表同导出（compat 承诺有单测 + 浏览器测试守住）。pretest 构建面转入 D2 需修（上表第 3 项）。
- **React 19 无雷点**（react-19-client-runtime 命中 / 必核项 7）：client 消费全集四 API（createElement/useEffect/useState/useSyncExternalStore）均为 React 19 保留 API；无 react-dom import、无 string ref、无 defaultProps/propTypes、无旧 context、不带 React 副本（模块表 require 宿主 React 19.3）。
- **node engines 兼容**（node-24-22-3 命中 / 必核项 8）：插件 `engines.node >=22.19` 只治理离宿主加载/本地测试；宿主进程内实际下限由宿主 engines（`^24.22.3 || >=26.13.1`）把关，区间覆盖无倒挂；对 0.3.x 宿主集成验证须用宿主要求的 node。

行为面注记（不修但知悉）：chat 预设下 `mm_view_image` 被排除属宿主统一行为（chat-tools，调用返回 UNKNOWN_TOOL，chat 模式可用性属产品决策）；pi-ai 目录增删由用户模型配置承担（pi-ai-model-catalog）。

## 下一步

按接管审核程序：「阶段 6 · 用户裁定」出裁定记录（ruling-record，覆盖上表 11 项 + 已预裁背景项落章）→「阶段 7 · 接管开发计划」出开发计划（dev-plan⑦）与任务书（①）；新能力（含 CG-16② locale 切 prompt 等）走 SPEC 门另批。本批 = 适配 + 标准化治理，版本 patch **0.0.4**。
