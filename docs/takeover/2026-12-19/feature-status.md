# ③ 功能状态表（阶段 2）— dsh-mm-resilience 接管 2026-12-19

<!-- 权威序：STATUS > roadmap > progress > plans > CHANGELOG；冲突单列一行并附两处行号 -->
<!-- 「已实现」判定物四选一并注明：测试名 / Config 读取点 / Remote 方法 / 提交号 -->

权威序落点：本仓**无 STATUS.md / session-roadmap.md**（docs/ 全量清点 2026-12-19：design-decisions / fault-report / patterns / phase-2026-11-18-ui-archive / plugin-page.{zh,en} / release-runbook / technical-report-root-cause / takeover / upgrade）。权威序实际落在 **CHANGELOG.md（0.0.1→0.0.3）+ docs/patterns.md（P1–P8）+ docs/design-decisions.md（含 supersession 注体系）**；docs/phase-2026-11-18-ui-archive.md 为归档件（自带 2026-11-23 supersession 注）。

判定物盘点基线：测试 11 件 83 用例全绿（ta2-test-baseline.md，clone 规程可复现）；Config 三字段读取点 `src/config.js` materializeConfig（:55）；Remote 面 `fanOutPixelBudget`（client/index.js:123）/ `listBundles`（client/index.js:306）；提交号取 git log 实锚。

| 功能 | 状态（已实现/进行中/缺失/状态不明） | 判定物（注明种类） | 出处（文件:行 或 提交号） | 推断? |
| --- | --- | --- | --- | --- |
| 贴图归档打标：image block 仅加 `offloaded:true`，零文本写入、身份保序 | 已实现 | 测试名：blocks.test.js「rewriteMessage: marks images offloaded ONLY — no text added, identity and order preserved」 | src/blocks.js:34-48 | 否 |
| 机器描述走独立上下文注入行（`form:'notice'`；无描述成功→不产行）【真机渲染未验，见⑤行为面】 | 已实现（逻辑级） | 测试名：blocks.test.js「archiveContextMessage: one frozen context message; only described images; null when none」+ integration.test.js A | src/blocks.js:86-101 | 否 |
| 贴图后首个模型请求零图片字节 | 已实现 | 测试名：integration.test.js A「paste → very first request carries zero image bytes; native bubble + context row」 | tests/integration.test.js:144 | 否 |
| 解析路由=会话当前所选模型；非多模态→归档不带描述（无独立路由） | 已实现 | 测试名：describe.test.js「capability gate: text-only route yields no entries and no stream calls」「missing route yields no entries without touching the llm」+ entry.test.js「text-only route archives with NO context message」 | src/index.js:84-89、src/describe.js:105 | 否 |
| 有界并发 / 单次超时 / 总额硬预算（批截止中止在途） | 已实现 | 测试名：describe.test.js「worker pool never exceeds describeConcurrency」「total budget is a HARD bound: in-flight calls abort at the deadline」「per-call timeout aborts a hanging stream」 | src/describe.js:28-29、:100-156 | 否 |
| attachmentId LRU 缓存 + 在途去重（同图重贴命中缓存） | 已实现 | 测试名：describe.test.js「LRU cache: same attachmentId described once across batches」 | src/describe.js:20、:122-146 | 否 |
| describe 全链 never-throw（失败=仅归档不带描述，不阻塞发送） | 已实现 | 测试名：describe.test.js「stream error yields no entry and never throws」+ entry.test.js「egress failures are tolerated and the rewrite still applies」 | src/describe.js 全链 | 否 |
| runtime-context 消息不重写（留给循环重投影） | 已实现 | 测试名：entry.test.js「pre-step: runtime-context messages are left for the loop to re-project」 | src/index.js:104、src/blocks.js:62 | 否 |
| `mm_view_image` 工具：read_image 消歧、仅视觉路由暴露（register `when`）、execute 严格路由门 | 已实现（**0.3 线 when 门静默失效**——T-A3 P1，见④ CG-02；0.2.x 线内有效） | 测试名：tool.test.js「when: exposes the tool only on image-capable routes」「execute: refuses on text-only routes (execute-time strict gate)」「definition: name, read_image disambiguation」 | src/tool.js:14-156、src/index.js:53 | 否 |
| 回看像素恰好传一次 + 下个 pre-step 出清（rode-once fence；error 轮/中断覆盖；重启至多多搭一轮） | 已实现 | 测试名：egress.test.js「rode-once fence: a fresh result rides the upcoming request, cleared only after it」+ integration.test.js E「error-turn survival」 | src/egress.js:57-96 | 轻（「重启后至多一轮」由 fence 空态语义+注释推得，无专门重启用例） |
| 出清走官方 pruner 模式（单节点 `surfaceOp:'replace'` + `sourceEventSeqs`，仅 content 变化） | 已实现 | 测试名：egress.test.js「multiple live results each get their own replace; content-only change」 | src/egress.js:76-87 | 否 |
| 宿主缺 surface API 时降级 no-op + 一次性 warn | 已实现 | 测试名：egress.test.js「missing surface or eventAt degrades to a no-op and resets the fence」 | src/egress.js:59-64、:98-102 | 否 |
| 像素预算对称接管（启用/再启用补齐缺失 pi-ai 路由行；显式值路由禁碰）【真机对称未验】 | 已实现（逻辑级） | 测试名：handover.test.js「takeover: fills ONLY absent rows when effective differs from official default」+ entry.test.js「handover: apply reconciles takeover; dispose reverts to official default」 | src/handover.js:75-98 | 否 |
| 对称交还（禁用 unset 仅仍等于插件应用值的行；手工差异值存活）【真机未验】 | 已实现（逻辑级） | 测试名：handover.test.js「revert: unsets ONLY rows still equal to the effective value (ours), keeps manual rows」「F1 regression: user-layer-only route … revert never phantom-unsets」 | src/handover.js:107-130 | 否 |
| 桌面双通道交还（宿主 dispose 钩子 + 客户端 `plugin-manager/changed` watcher）【桌面真机未验】 | 已实现（逻辑级） | 提交号：3e6f240（desktop-effective disable handover via client watch）+ 测试名：client.test.js「disable handover: plugin-manager/changed with our bundle disabled unsets rows equal to the committed value」 | client/index.js:302-344、src/handover.js | 否 |
| Config 三字段（maxImagePixels 4194304 / maxDescribedPerMessage 20 / describeConcurrency 4，默认=官方；三字段全 `.volatile()`） | 已实现 | Config 字段读取点：src/config.js:32-36（schema+默认值）、materializeConfig（:55，volatile `{get()}` 透传）；测试名：config.test.js「defaults are the official takeover values」「volatile {get()} handles are unwrapped」 | src/config.js | 否 |
| 设置卡官方同构（无「已覆盖」徽章；「恢复默认」值≠默认才现；保存状态行「已保存」；StrictMode 安全）【真机 GUI 未验】 | 已实现（逻辑级） | 测试名：repro-form-model.test.js V1.A–V1.H（V1.F「StrictMode/remount safety: hoisted controller survives remount」、V1.G「reset-control rule: shows iff value differs from default」、V1.H「save of a non-pixel field lands and shows the 已保存 status line」） | client/index.js:190-288、:349-375 | 否 |
| 像素 fan-out：保存写全部当前 pi-ai 路由 / 恢复默认 unset 路由覆盖；版本冲突重试一次；不触 DeepSeek 原生路由（NS 恒 `llm-pi-ai`） | 已实现 | Remote 方法名：fanOutPixelBudget（client/index.js:123）；测试名：client.test.js「fan-out: set ops to every provider route, revision-fenced with one conflict retry」「fan-out: budget === null emits UNSET ops (restore-official path)」 | client/index.js:123-149、:37 | 否 |
| 插件页详细介绍双语（locale meta.detail 按语言链指向包内文档） | 已实现 | 测试名：contract.test.js「locale: meta.detail names an existing per-language user doc」+「locale: zh/en meta present」 | locale/{zh,en}.json、docs/plugin-page.{zh,en}.md | 否 |
| 无插件状态自愈（settings 服务缺→接管/交还 no-op 不抛） | 已实现 | 测试名：handover.test.js「takeover: no write when … absent settings service is a no-op」「revert: absent service … warn-only, never throws」 | src/handover.js:76、:108 | 否 |
| 插件禁用后日志可回放（零自定义事件类型） | 已实现 | 测试名：integration.test.js F「plugin-disabled replay: the log derives without the plugin; no custom event types were emitted」 | tests/integration.test.js:267 | 否 |
| 测试套件（契约门/单测/集成/客户端冒烟/官方 form-model 复现台/交还专项，11 件 83 用例） | 已实现 | 测试名：全套（ta2-test-baseline.md 83/83，clone 可复现） | tests/*.test.js | 否 |
| OIDC 全链路自动发布（tag push → CI → npm publish） | 已实现 | 提交号：1886f5d（v0.0.3 首个全链路 OIDC 自动发布，npm 0.0.3 实锚） | .github/workflows/release.yml | 否 |

### README.md（77 行）功能声明句对账结论

- §工作原理（L7-23）与 §设置卡（L25-35）全部功能声明句**均有判定物**（上表逐行对应）；L49-58 桌面验收清单为真机验收工具（非实现声明），待沙箱执行（⑤风险表行为面行）。
- **功能声明句失真 0 项**。非能力声明的事实句失真 1 项：**README.md:77「v0.0.1，全本地，零远端；升版与发布须经人工定夺」**——实际 package.json:3 = 0.0.3、远端 github.com/GeerMrc、npm latest 0.0.3、release.yml OIDC 自动发布已在跑（CHANGELOG.md:5 头部「v0.0.1 冻结至人工升版决策；全本地零远端发布」为同簇过期句）。→ ④ CG-14。
- 轻微滞后 1 项：README.md:73「当前阶段（…2026-11-18）」指针落后于 CHANGELOG 0.0.3（2026-11-23）→ ④ CG-15。

### docs/plugin-page.{zh,en}.md 声明句对账结论

- 双语两文档全部声明句（解析归档/零重发、三设置项默认值、恢复默认控件、气泡原生+折叠行、非多模态无行、mm_view_image 仅视觉路由、fan-out 全路由、对称开关）**均有判定物，失真 0 项**；locale/{zh,en}.json meta.description 与 plugin-page 内容一致（初筛 docs 组 locale 对账 review 项人工核销）。
- 呈现类声明（气泡一致/折叠行）判定物为测试级；真机 GUI 验证未做（0.2.2-rc.5 线的旧气泡形态实测有 CHANGELOG 记录，2026-11-19 重构后的折叠行形态无真机记录）——真机项，见⑤。

进度文档自相矛盾：`README.md:73「当前阶段（设置卡官方对齐与 UI/UX 打磨，2026-11-18）」 vs CHANGELOG.md:7「## 0.0.3（2026-11-23）」`——阶段指针滞后，非实质矛盾（归档文档自带 supersession 注）；记 ④ CG-15，无其他进度文档互斥。

重建取证（无计划文档时）：未发版提交数 **0**（HEAD `bdd15bd` == tag `v0.0.3`，`git rev-parse HEAD` + `git tag -l` 实锚）；能力清单来源 = README §工作原理 + docs/plugin-page.{zh,en}.md + CHANGELOG 0.0.1 聚合段（四要素条目含机制描述）。
不可重建（待用户补述）：`<!-- 0.2.2-rc.5 线用户在场实测的原始会话/截图不在仓内（CHANGELOG 2026-11-19 条目仅存叙述）；重构后折叠行形态、0.3 线全部行为面——待沙箱复验，非不可证，仅本轮未验 -->`
