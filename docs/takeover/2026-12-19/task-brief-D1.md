# ① 任务书 D1 — register 迁移（P1）

- 任务名 / 仓 / 日期：register 双参静默失效迁移 / dsh-mm-resilience / 2026-12-19
- 目标：`ctx.tools.register(def, { when })` 迁移到 0.3 线 `AgentToolRegistry`（include/set）形态，when 路由门控行为等价恢复；0.2 线不回退断裂。
- 前置：无（首任务）；上游锚 `git -C /Volumes/IPFSJK/Zcode/deepseek-harness show dsh-v0.3.0-rc.1:packages/core/tools/src/agent-tools.ts`（set/include 契约）与 `index.ts:168`（单参 register）；0.2.2-rc.5 同文件对照（双参 when 当时合法——迁移不得破坏 0.2 线激活：**双形态兼容写法**，若 AgentToolRegistry 在 0.2 线不存在则需 feature-detect 分支：有 registry 走 set、无则回退双参 register）。
- 验收：① tests/tool.test.js 的 when/execute 全组按新形态更新后绿；② **新增非多模态路由负面用例**（无 image 能力 modelSelection 下工具不出现在注册表）+ 多模态正面用例；③ tests/entry.test.js 接线用例更新后绿；④ `pnpm test` 全量绿（83+ 基线上不减量）；⑤ grep `register(.*, *\{` src/ 零残留双参形态（除非 feature-detect 回退分支内且有注释锚 0.2 线依据）。
- 裁定引用：ruling-record ⑥ Top1 / R1；dev-plan D1。
- 证据落位：`docs/takeover/2026-12-19/tb-exec-log.md`（执行日志追加节）+ git diff。
