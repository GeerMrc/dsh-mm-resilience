# ① 任务书 D3 — 声明面同笔（peer/engines/devDeps/pretest/兼容句）

- 任务名 / 仓 / 日期：0.3 线准入双声明与依赖对齐 / dsh-mm-resilience / 2026-12-19
- 目标：package.json 声明面一次性同笔对齐 0.3 线（前置：D1+D2 已修复并本地全绿——**修复前不放宽 peer**，防 when 静默失效版进 0.3.x profile）。
- 内容：① peer `@deepseek-ai/dsh-llm` → `>=0.2.0-rc.1 <0.4.0`（下界保留双线）；② `engines.dsh: ">=0.2.0-rc.1 <0.4.0"` 同 range 双声明；③ devDeps：`@deepseek-ai/cordis` 补 `4.1.0`（lockfile 现值副本）、`@deepseek-ai/dsh-llm` 补 `0.3.0-rc.1`、`dsh-client-ui-primitives`/`dsh-client-ui-settings` 升 `0.3.0-rc.1`、**`dsh-client-store` 整行移除**（F2 死钉）；④ pretest 路径 `src/settings-form/` → `src/client/settings-form/form-model.ts`；⑤ docs/plugin-page.{zh,en}.md 加「兼容 DSH 0.2.2–0.3.x」句（双 0.x 标记规范：插件带 v 前缀、宿主带 DSH 限定词）。
- 验收：① `node -e "require('semver').satisfies(...)"` 双值断言（0.3.0-rc.1 与 0.3.0 各一次，range `>=0.2.0-rc.1 <0.4.0`，includePrerelease:true）均 true；② `pnpm install` 后 `pnpm test` 全绿（repro-form-model 用例若因 0.3.x 官方模型行为差异红——按官方实际行为更新断言并在执行日志说明差异点）；③ `npm pack --dry-run` 白名单含 plugin-page 双卡与 locale/，不含治理文档；④ lockfile 刷新提交。
- 裁定引用：ruling-record 裁定 3/4/10（待追认默认值）+ 0a 已裁；dev-plan D3。
- 证据落位：tb-exec-log.md D3 节 + package.json diff + semver 断言输出。
