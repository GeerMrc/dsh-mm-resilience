# T-A6 交叉验证报告 — dsh-mm-resilience 接管 2026-12-19

- 验证 Agent：T-A6（独立交叉验证，全新上下文，未参与 T-A1–T-A5 任何执行/汇总）
- 验证日：2026-12-19；对象仓 HEAD `bdd15bd`（= tag v0.0.3，工作树仅新增 docs/takeover/、docs/upgrade/ 审核产出，`git status` 实核）
- 语义（review-gates §3 / takeover-review 阶段 5）：先以 ②–⑤ 清单为下界核「无遗漏 / 无曲解 / 无擅自升降级」，再找清单外缺口与技术债；已取证事实引用原判定物，不重复取证（源码真伪抽查除外——那是交叉验证的法定动作）。
- 本报告只写本文件；⑥ 报告 L26–28 的「交叉验证结论」占位由编排/T-A7 以本文件回填或引用。

---

## 一、下界三无逐项结论

### 1.1 无遗漏 — **通过**

| 核对项 | 结论 | 证据 |
| --- | --- | --- |
| 初筛 14 findings 逐条去处（diagnose-rc1.json 逐条对 ④） | **全部有去处，0 条蒸发** | 映射表见下 |
| T-A3 breakage 需修 3 项在 ⑥ 断代节在册 | **3/3 在册** | ⑥「断代面 · 需修 3 项」表 vs breakage §四需修清单逐行对应 |
| ⑥ 11 裁定项与 ④⑤ review/待裁项对应 | **④⑤ 侧无缺漏；⑥ 侧 9 项承接 + 2 项披露新增**（见 1.1.3） | ④ CG-05/12/13/16（review×4）、CG-09/06/04/11/14/15/10（待裁/P3 处置）、⑤ R3/R7/R8 全部在裁定表有落点，无一条 ④⑤ 待裁项缺席 |
| 计数复核 | **② 12 / ③ 23 / ④ 16 / ⑤ 8 / 初筛 14，全部实读吻合** | ② L5–L16=12；③ 表体 L12–L34=23；④ CG-01–CG-16 实数 P0×0/P1×2/P2×6/P3×4/review×4=16；⑤ R1–R8（高2/中4/低2）；diagnose-rc1.json 实数 P1×2/P2×5/P3×1/review×6=14 |

#### 1.1.1 初筛 14 findings 去处映射（diagnose-rc1.json 序）

| # | 初筛 finding（组/级） | 去处 |
| --- | --- | --- |
| 1 | compat P1 peers 无 devDeps 副本 | ④ CG-01（P1，开放） |
| 2 | migration P1 双参 register | ④ CG-02（P1，开放） |
| 3 | compat P2 devDeps 钉旧线 | ④ CG-07（P2，开放，并 #3+#4 两条） |
| 4 | compat P2 dsh-client-* 混用 | ④ CG-07（同上） |
| 5 | engineering P2 原文 client 无标准脚本 | **降级 review 并入 CG-08**（CG-08 行内注在档，正本条款支撑见 1.3） |
| 6 | engineering P2 pretest 编译依赖内部源 | ④ CG-06（P2，开放） |
| 7 | git P2 .tgz 入库 | ④ CG-09（P2，处置待裁定=裁定项 3） |
| 8 | quality P3 空 catch ×1 | ④ CG-10（P3，裁定项 9）——**覆盖面欠账见清单外 F1** |
| 9 | docs review 语言集合不对称 | ④ DOC-1 核销（已核实记录，profile/plugin-page 双语覆盖链在档） |
| 10 | docs review locale 文案对账 | ④ DOC-1 核销 + ③ 逐句对账（失真 0，实锚失真转 CG-14） |
| 11 | entry review 无 name export | ④ CG-13（review，裁定项 11，来源真实性见 1.1.3） |
| 12 | entry review unbuilt source 入口 | ④「有意偏离」注释行 + ②「入口与形态」行记录即闭环 |
| 13 | injection review agent/pre-step 污染 | ④ 人工面核销 #1（复核合规，正本条款见 1.3） |
| 14 | migration review 无 engines.dsh | ④ CG-05（review，裁定项 10） |

**账目核平**：8 行承接（9 条 findings，CG-07 并 2）+ 8 行人工新增（CG-03/04/08/11/12/14/15/16）+ 4 条 review 核销闭环 + 1 条 P2 降级并入 = 9+4+1 = **14**，与 ⑥ L16 口径一致。

#### 1.1.2 断代面 3 项核对

| breakage §四 | ⑥ 断代节 | 判定 |
| --- | --- | --- |
| P1 register 迁移（tool-registry-roots） | 需修表第 1 行 | 一致 |
| P2 listBundles（D1） | 需修表第 2 行——修法由单形态 `({})` 升级为**双形态 fallback** | 非曲解，是 T-A4 反向发现（0.2.2-rc.5 网关同款严格校验 + 零参签名，本次源码抽查证实，见 1.2 ②）驱动的修法修正，⑥/④/⑤ 三处口径一致并同步「先补核 0.2 线 cancellation 形参」未决注 |
| P2 声明面（D3+D2） | 需修表第 3 行——扩展为「peer+engines.dsh+devDeps+pretest」簇 | ⑥ 明示映射 CG-04/05/01/07/06，是 ④ 各行的聚合呈现，非改写；「P1 修复后才放宽 peer」的顺序约束两处一致 |

「1 条需修 + 3 条命中不修 + 79 条不命中」（83 条 guide 条目）两处口径一致。

#### 1.1.3 11 裁定项构成与 CG-13 来源真实性

- **9 项承接 ④⑤**：裁定项 1←CG-12(+⑤R8)、2←CG-16、3←CG-09、4←CG-06(+⑤R3)、5←CG-11(+⑤R7)、8←CG-14/15、9←CG-10、10←CG-04/CG-05、11←CG-13。④ 的 4 条 review 行与全部待裁/P3 处置行**每行恰有一个落点，无缺漏**。
- **2 项为 ⑥ 汇总层新增**（非 ④⑤ 行）：裁定项 6（release-preflight.mjs 未装——表内自注「④ 未单列缺口」）与裁定项 7（契约测试补装形态——表内框定为「模板必装 3 件之一」前提差异）。两项均为**披露的新增裁定项**，不构成对既有清单的篡改；但严格按「④⑤ review/待裁项一一对应」口径，它们是 ④ 层的欠账（模板标准件缺口未立 CG 行）由 ⑥ 补面。**处置建议**：dev-plan 将两项以整改行落章即可，无需退回 ④ 重出（裁定表已给用户决策面，信息无丢失）。
- **CG-13（第 11 项）来源真实性——三锚全实**：① diagnose-rc1.json 第 11 条 entry review「entry exports no name: src/index.js」在档；② plugin-contract §1 function 形态 named export 集**确含 `name`**（`name / inject / Config / apply`，正本 L12 实读）；③ 仓 src/index.js 导出面实读仅 `Config`（:27）/`inject`（:30）/`apply`（:36），无 `export const name`。判定物链完整，非虚构缺口。

### 1.2 无曲解（源码抽查）— **通过，三项判定全部属实**

抽查方法：`git -C /Volumes/IPFSJK/Zcode/deepseek-harness show <tag>:<path>` / `ls-tree` 直读两 tag 源码，与本轮审计三处关键判定比对。

| # | 被验判定 | 抽查结论 | 源码实录 |
| --- | --- | --- | --- |
| ① | 0.3.0-rc.1 register 单参、0.2.2-rc.5 双参合法（CG-02/breakage 必核项 1 定谳） | **属实** | rc.1 `packages/core/tools/src/index.ts:168` — `register(tool: ToolDefinition): () => void`，体内无任何 options/when 读取（:170–197 层插入）；rc.5 同文件 :128 — `register(definition: ToolDefinition, options: ToolRegistrationOptions = {}): () => void`（双参 + when 门控当时合法） |
| ② | 0.2.2-rc.5 网关严格校验形参且 listBundles 零参、0.3.0-rc.1 单参（CG-03/R2/T-A4 人工补核） | **属实** | 两 tag `packages/api/gateway/src/client/index.ts` prepareInvocation 同款：`expected = descriptor.parameters.length`（含 projection 抵扣），`values.length !== expected && !hasCallerSignal` 即抛 `client api: … expected N argument(s), got M`——不区分可选参（rc.5 约 :508–515、rc.1 约 :510–521，与审计引证行吻合）；`packages/boot/plugin-manager/src/index.ts`：rc.5 :500 `listBundles(): Promise<BundleInfo[]>`（零参），rc.1 :526 `listBundles(options?: ListBundlesOptions): Promise<BundleInfo[]>`（单参）。推论成立：零参调用在 0.3.x 抛「expected 1, got 0」；`({})` 单形态在 0.2.x 反向抛「expected 0, got 1」——双形态修法依据为真。「rc.5 是否声明 cancellation 形参」报告自身标注未核，无冒充已核 |
| ③ | form-model 路径：rc.1 在 `src/client/settings-form/`、rc.5 在 `src/settings-form/`（CG-06/D2/breakage 必核项 2） | **属实** | `git ls-tree -r --name-only` 两 tag：rc.1 = `packages/client/ui-primitives/src/client/settings-form/form-model.ts`（多一层 `client/`）；rc.5 = `packages/client/ui-primitives/src/settings-form/form-model.ts`。pretest 路径迁移判据为真 |

附带交叉印证（不重复取证，仅锚原判定物）：ui-patterns §3「配方四步 + 第 4 步 null 门」「频率门控三型」「文案语言=注入时定死的持久化原文串/注入前定语/`locale.preference` 可选路」逐字在档，支撑 ④ 人工面核销 #1/#2 与 CG-16 判级理由；legacy-audit §1 契约核对表「工具/注入」③ 气泡污染条款、注入② 自定义 kind 前缀正例（`<插件id>-notice`、`<插件id>/notice`）在档，支撑 CG-12 判级与注入核销。

**一处引用精度小疵（不构成曲解）**：④ DOC-1 称 README zh-only 属有意「profile 已记」——② 实读只记了用户面双语覆盖（plugin-page 双语 + locale 双语）与入口形态，**无一行明记「README zh-only 有意」**；有意性实际由 README 自身头注（L3：用户文档走 plugin-page/locale）与 ③ 对账承载。结论链未受影响（核销判定本身成立），建议 ruling-record 措辞改引 README L3 + ③ 为据。

### 1.3 无擅自升降级 — **通过，三项操作均有正本条款**

| 操作 | 正本条款（引用号） | 核对结论 |
| --- | --- | --- |
| 工程 P2（原文 client 无标准脚本）→ review 并入 CG-08 | legacy-audit §1「工程面三项」决策序末支：「提交进仓的原始 client（`exports["./client"]` 指向树内文件，本就无需构建）→ 四条标准脚本全无时 P2（无任何检查故事），**至少有 test/pretest 时 review**」——本仓有 test/pretest（package.json:34–36 实读），落 review 支成立 | 降级**有据**；且实质未丢级：P2 落在 CG-08「全仓无 tsconfig/typecheck 检查故事」（legacy-audit §1「TS 构建链完整性」/takeover-review 阶段 4「脚本与 tsc 均缺→记检查故事缺失缺口，按分级表定级」+ §2 纯 JS 仓 runbook 路 B，分级表 P2 档）——净severity 无损失 |
| 注入 review（agent/pre-step）核销为合规 | legacy-audit §1 契约核对表「工具/注入」③：「定位处理器后人工确认——是否把文本写进了用户消息 content（应改为追加独立 notice 消息）」+ takeover-review 分级表 review 行：「确认非缺口的 review 项在差距报告里降为『已核实记录』（不改初筛输出）」 | 核销**有据**且为 review 级的文档化路径（非 P 级降级）；本 Agent 读码独立复核：rewriteMessage 仅加 `offloaded:true`（blocks.js:34–48），描述走独立冻结 notice 消息（:86–101），与核销记录 #1 一致 |
| 文档失真 0 功能项（DOC-1 核销） | takeover-review 阶段 4「README/docs 与实际能力对账（**无条件**）」行：「docs 组候选经人工确认后升档或降为『已核实记录』」+ 同分级表 review 行 | 核销**有据**；且对账发现的真失真**未**被抹掉——实锚句落 CG-14（P3）/CG-15（P3），③ 附逐句判定物清单 |
| 升级面抽查（无擅自升级） | CG-12/CG-16 判 review：分别由 legacy-audit 注入② 前缀正例条款、ui-patterns §3 文案语言条款支撑；CG-05 判 review：plugin-contract §4 engines.dsh「双声明同值」支撑；CG-11/14/15 为人工新增行（无初筛基线可比），P3 与分级表「小问题」档相称 | **无无据升级** |

---

## 二、清单外新增（第二半：下界之外的缺口与技术债）

本轮读码范围：src/*.js 全 7 件、client/index.js 全文、package.json、cordis.patch.yml、README.md、CHANGELOG.md（头部+0.0.1 节）、locale/{zh,en}.json、.gitignore、.github/workflows/、tests/ 件名与 contract/client/stub-css-loader 细读、pnpm-lock.yaml 定向查证。

### 新增发现

| # | 级（建议） | 发现 | 证据 | 建议去处 |
| --- | --- | --- | --- | --- |
| **F1** | **P3** | 空 catch 债覆盖欠账：CG-10 只圈了 1 处，仓内共 4 处未具名 error 的 `} catch {`——src/tool.js:59（`imageCapable`，吞 `resolveModelInfo` 错误返回 false，无注释无 error 名）、src/describe.js:48（`routeImageCapable`，同型）、client/index.js:141（fanOut attempt，有 reason 路径但无 error 名）；初筛 quality 组只计 tool.js:105（启发式把含 `return` 的 catch 视作已处理）。行为上「resolve 失败=视为非视觉路由」是可辩护缺省，但按 CG-10 同款「names the error and why」标准应一并补 | `grep -rn "catch {"` 四处命中（本轮实录）；node 行为语义：transient llm 错误被吞为 false | 并入 CG-10 随批小修（同款 `catch (error)` + 一句理由） |
| **F2** | **review** | devDep `@deepseek-ai/dsh-client-store@0.1.2-alpha.2` 全仓**零消费**（src/client/tests/cordis.patch.yml grep 零命中），且其 peer 集把 `react@18.3.1` + zustand@4.4.7/immer/use-sync-external-store 拖进 dev lockfile（pnpm-lock.yaml:23/:398/:628，react@18.3.1 在 lockfile 内唯一消费链即此包）——脚手架 exemplar 残留嫌疑。CG-07 现行修法「三件统一升 0.3.0-rc.1」会把死钉忠实地升上去 | 本轮 grep + lockfile 实读 | dev-plan 修正 CG-07 修法：三件改两件（primitives/settings 升级）+ **store 出清**（或补记保留理由）；与裁定项 4 同 PR 面 |
| **F3** | **P3** | `scripts.test` 用已弃用 `node --loader`：node v22.23.2 实跑即打 `ExperimentalWarning: --experimental-loader may be removed in the future; instead use register()`（每轮测试都打）。当前可用、非阻断，但弃用面已在现行解释器线上活跃，node 自身给出迁移一行式（`--import` + `module.register`） | 本轮 `node --loader ./tests/stub-css-loader.mjs -e` 实跑输出（警告原文在档） | 标准化治理批随 CG-08 scripts 卫生一并迁移 |
| **F4** | **P3** | CHANGELOG.md:23 `## 0.0.1（未发布）` 标题过期——与三仓现实相悖（npm versions 含 0.0.1、git tag v0.0.1 在档，ta4 tag↔npm 差集仅 0.0.0-stage），同簇句 CG-14 只圈了 README.md:77 与 CHANGELOG.md:5 头部句，未含此行 | CHANGELOG.md:23 vs ta4 npm/tag 证据（引用原判定物） | 并入 CG-14 修正范围（随批扫尾同簇过期事实句） |
| **F5** | **review** | 生产客户端卡片每次挂载无条件 `console.info` 打设置 ns snapshot JSON（client/index.js:199–202，Card useEffect）——诊断叙事（保存失败取证链）有意为之，但无 debug 门控，插件页每次进入都产一行生产日志噪音 | client/index.js:199–202 本轮实读 | 观察项：随 0.0.4 加 debug 门或降级为 `console.debug`；不阻断 |

### 干净面（明确「未发现」）

- **package.json `exports` ↔ `files` 白名单一致性**：未发现缺口——exports 四键目标（src/index.js、client/index.js、locale/*.json、package.json）全部落在 files 白名单（src/client/locale + always-included）；根目录两个历史 .tgz 不在白名单、不会入 tarball；plugin-page 双语逐文件在白名单（v0.0.2 事故已修，contract.test.js 锁定）。
- **`dsh.client.inject` 四包 ↔ client/index.js 实际消费四服务**：未发现缺口——locale 包→`ctx.locale.bind/register`（:365–366）、ui-renderer→`ctx.slots.inject/register`（:379）、ui-settings→`ctx.configForms.get`（:123/:309–310/:374）、api-remotes→`ctx.remote.$on/pluginManager`（:303/:306），四包对四服务零冗余零缺失；contract.test.js「dsh.client matches the proven exemplar exactly」锁死清单。
- **CHANGELOG 最新条目 ↔ package.json version**：未发现缺口——0.0.3 对 0.0.3（CHANGELOG:7 vs package.json:3）。
- 其余读码面（config schema/volatile、handover 双通道、egress fence、describe 预算池、patch 信封、locale meta.detail 指向）：未发现 ②–⑤ 之外的新问题。

---

## 三、总判定

**通过。**

- **无遗漏**：14/14 初筛 findings 有去处（含降级/核销口径账目核平）；断代需修 3/3 在册；④⑤ review/待裁项在 11 裁定项中无缺漏。
- **无曲解**：三项源码抽查（register 签名、网关校验+listBundles 形参、form-model 路径）**全部属实**，任一不实即驳回的门槛未触发。
- **无擅自升降级**：三项降级/合并/核销操作各有正本条款号支撑（legacy-audit §1 工程面决策序、§1 注入③ 条款、takeover-review 阶段 4 对账行 + review 分级表「已核实记录」条款）。

随判附带（不改变通过判定，供 T-A7/裁定与 dev-plan 吸收）：

1. 清单外新增 **5 条**（F1 P3 / F2 review / F3 P3 / F4 P3 / F5 review），建议归并：F1→CG-10、F4→CG-14、F3→CG-08 同批、F2→CG-07 修法修正、F5→观察项；其中 F2 影响 CG-07 修法内容（死钉应出清而非升级），建议入 dev-plan 任务书。
2. 裁定项 6/7（release-preflight、契约测试补装）系 ⑥ 汇总层新增、④ 未立行的欠账——已披露、无需退回重审，落 dev-plan 整改行即可。
3. DOC-1「profile 已记」措辞精度小疵：改引 README L3 + ③ 对账为据。
4. ⑥ L26–28 交叉验证占位待以本报告回填（本轮按只读纪律不动 ⑥）。

下一步：通过 → 交 T-A7（阶段 6 用户裁定：ruling-record 覆盖 11 项 + 预裁背景项 + 本报告 F1–F5 与附带事项的归并处置）。
