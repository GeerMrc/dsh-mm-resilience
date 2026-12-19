# ⑤ 风险清单（阶段 4）— dsh-mm-resilience 接管 2026-12-19

<!-- 列语义：风险（含触发面与后果）/ 级（高=行为破损面、中=流程面、低=观察面）/ 验证方式（验收口径）/ 结果（已验/未验/已缓解）/ 处置建议（缓解动作） -->

| 风险 | 级 | 验证方式 | 结果 | 处置建议 |
| --- | --- | --- | --- | --- |
| R1 · P1 register 迁移的行为等价风险。触发面：src/index.js:53 + src/tool.js:150-156（CG-02 迁移 AgentToolRegistry.set 的四个挂点：agent/created、条件输入事件、agent-preset/selected、加载时 ctx.agents.list() 逐个 set）。后果两向：门控漏挂→非多模态会话可见并调用 `mm_view_image`（execute 严格路由门拦下、模型收报错——原 when 失效同款静默形态）；门控过严→多模态会话工具消失（核心回看能力丢失）。 | 高 | **验收必须含非多模态路由负面用例**（0.3 沙箱 profile：非视觉模型会话探针断言工具不可见）+ 多模态路由正面用例（工具可见且 execute 成功）+ tool.test.js when/execute 全组回归绿（「execute: refuses on text-only routes」保留为第二道闸证据） | 未验（修复未开始） | 迁移按 T-A3 必核项 1 指南面；execute 内严格路由门（src/tool.js:81-89）保留不删；沙箱双路由冒烟过关才进 CG-04 放宽 |
| R2 · listBundles 修复的桌面端回写通道回归风险（含**双线兼容新发现**）。触发面：client/index.js:306（CG-03）。后果：T-A3 建议的 `listBundles({})` 单形态会破 0.2.x 线——0.2.2-rc.5 Client 网关同为声明形参严格校验（`gateway/src/client/index.ts:508-515`，本轮审计补核 tag 锚）且该线为零参签名，`({})` 将抛「expected 0 argument(s), got 1」被既有 try/catch 吞为 warn→**桌面禁用交还通道在 0.2.x 宿主反向失效**（除非 listBundles 声明了 cancellation 形参，未核）。 | 高 | 0.2.2-rc.5 与 0.3.0-rc.x **双 profile 禁用/启用冒烟**：禁用后查 pi-ai 路由 `requestImagePixelBudget` 覆盖行交还、再启用接管补回（README 验收清单第 7 条即现成脚本）；控制台无 arity warn | 未验 | 双尝试 fallback（先 `listBundles({})` 捕 arity 错再 `listBundles()`，均在既有 try/catch 内）或宿主版本门分支；先补核 0.2 线 listBundles descriptor 是否声明 cancellation（决定 `{}` 是否被误读为 signal） |
| R3 · pretest 路径迁移的测试链风险。触发面：package.json:36 + tests/repro-form-model.test.js:23（CG-06/CG-07，devDep 升 0.3.x 时）。后果：路径不改→tsc 报文件不存在、`pnpm test` 全红（易误判为升级破损）；路径改对但 0.3.x form-model 行为面变化（V1 系列断言的官方语义漂移）→repro 断言失败。 | 中 | 升级 PR 内 `pnpm test` 全绿（pretest 先行成功）；repro 断言若红，按 0.3.x 官方实际行为更新断言并在 PR 说明（测试描述行为纪律） | 未验（现线闭合：0.2.2-rc.5 路径可达，ta2 §5 实证 14852 bytes 在档） | 路径迁移与 devDep 升级**同 PR 原子提交**；备选路 vendor form-model 进仓 `tests/`（脱耦合，但失去「真官方模型复现台」对新版的持续对账价值——二选一交裁定） |
| R4 · 测试解释器环境约束。触发面：仓 `engines.node >=22.19` + pnpm 11 依赖 `node:sqlite`（≥22.13）；shell 默认 node v20.18.3 下 pnpm 直接崩（`ERR_UNKNOWN_BUILTIN_MODULE`，MAINTENANCE M14/L20 同型症状）。后果：环境错配被误判为「基线不可复现」。 | 中 | clone 规程三值预检 + 以 nvm v22.23.2 为解释器跑 install/test（ta2 已定型规程） | 已缓解（ta2 实证 83/83；release.yml setup-node 22 现解析 ≥22.19，CI 面无此约束） | 接管期间一切本地验证固定走 ta2 规程（nvm 22 + 宿主内嵌 pnpm.cjs）；文档化进整改 runbook |
| R5 · packageManager 10.11.0 vs 宿主内嵌 pnpm 11.28.5 偏差。触发面：package.json:70。后果观察：11 的 manage-package-manager-versions 自切换使实际执行者为 10.11.0，当前零行为偏差；残余面=未来 lockfile/特性漂移（低概率）。 | 低 | install 输出含 `using pnpm v10.11.0`；frozen-lockfile 幂等 | 已观察无偏差（ta2 §1/§7 实测） | 观察项挂账：不主动升 packageManager（升 11 需全仓回归，收益为零）；偏差再现时按 ta2 规程定位 |
| R6 · 0.3 stable 发布后的准入拒装窗口。触发面：peer `<0.3.0`（CG-04）+ DSH 0.3.0 stable 发布（profile 断言「发布当日即拒装」，形态 B·显式区间到期型）。后果：0.3 宿主用户升级后装不上/更新不了插件（功能不可用投诉面）；当前拒装是**设计内保护**（防 when 静默失效版本进 0.3）。 | 中 | `npm view dsh-mm-resilience` peer 生效性 + 0.3 profile 安装冒烟（修复版）；host-upgrade §2 封顶形态表复查 | 现状即拒装（保护态，符合预期） | P1 修复+双线沙箱验证后**尽快发适配版**（0.0.4：peer `<0.4` + engines.dsh + CG-02/03）；窗口期内 README/plugin-page 披露兼容矩阵 |
| R7 · 整改期无 push/PR CI 门。触发面：仓无 ci.yml（CG-11），仅 tag 触发 release.yml。后果：适配期多轮修改（迁移+升级+路径改）唯一回归门是本地 `pnpm test`——漏跑即裸提交。 | 中 | 补装 ci.yml 后首个 push run 绿 | 缺（门未建） | 短期纪律：适配 PR 每改动跑 `pnpm test`（+CG-08 后 `pnpm typecheck`）；整改段尽早补 ci.yml（install → typecheck → test） |
| R8 · source kind 改名的两族并存（若 CG-12 裁定改名）。触发面：blocks.js:99 历史 vs 新 kind。后果：历史会话行（`mm-image-archive`）与新版行（`mm-resilience-*`）标签并存——渲染面均折叠行、未知 kind fall through，**无功能破损**，仅 producer 标签不一致；改名越晚历史行扩散面越大。 | 低 | 改名版发布后旧会话回放渲染正常（折叠行可展开）+ 新会话行 kind 正确 | 未验（待裁定后才存在） | 若裁定改名，随 0.3 适配 PR 一并（同版本扩散面最小）；CHANGELOG 记迁移说明 |

必含行（有则填）：

- **测试基线不可复现项**：无——干净 clone 一次全绿 83/83（ta2-test-baseline.md，归因三分全部为「无」）。
- **历史密钥**：零命中——`scan-secrets.mjs --root` 171 blobs 全量扫描 no secret-looking content（ta4 机械证据）；无内容级可疑项。
- **大文件**：零命中——`git rev-list --objects --all` + cat-file batch-check >5MB 过滤为空（ta4）。
- **TODO/FIXME 债务**：src/client/tests 内 `TODO|FIXME|XXX` grep **零命中**（本轮复 grep 与初筛 debt 组一致）——记录零命中，无热点文件。
- **行为面四项**（真机项注明）：
  1. 对称交还（禁用后官方默认恢复）：设计在档（src/handover.js + client/index.js:302-344 watcher + CHANGELOG 0.0.1 聚合段四要素）；单测覆盖 handover.test.js×8 + client.test.js 禁用通道；**真机验证未做（待沙箱 profile 禁用/启用 + dump-config 前后对照）**——0.2.2-rc.5 线宿主行为级实证存在（ui-patterns §2 v0.6.0 轮），本仓自身未做。
  2. 注入呈现（自定义 kind 折叠行）：`form:'notice'` 走官方上下文注入行；逻辑级测试锁定（blocks/entry/integration A）；**真机 GUI 渲染未验（zh/en 双界面）**——0.2 线历史实测为重构前旧气泡形态，现行折叠行形态无真机记录。
  3. 设置表单控制器位置：**已验合规**——`new SettingsFormModel` 在 apply() 层创建（client/index.js:350 经 :374 调用），组件体内无创建；repro-form-model.test.js V1.F StrictMode/remount 安全锁定。
  4. 版本门 feature-detect：**已验无需守卫**——全仓零 `agent.model`/`.model.select(` 消费（本仓不用 0.2.2+ 子代理路由 API）。

阶段 4 其余人工面结论（非风险、入④）：TS 构建链缺口修法=纯 JS 仓路 B checkJs（CG-08）；host 侧中文文案三簇判级建议=记录接受+披露（CG-16，裁定项）；空 catch 需补 err 名（CG-10）；文档失真实锚 1 项（CG-14）+轻微滞后 1 项（CG-15）。
