# ① 任务书 D2 — listBundles 双形态 fallback（P2）

- 任务名 / 仓 / 日期：listBundles 无参调用断代修复 / dsh-mm-resilience / 2026-12-19
- 目标：client/index.js:306 的 `pluginManager.listBundles()` 在 0.3.x 抛 arity 错——改为双形态 fallback，0.2.x（零参签名）与 0.3.x（单参严格校验）两线都通过，桌面禁用交还通道两线不失效。
- 前置：动手前补核 0.2 线 listBundles descriptor 形参声明（`git show dsh-v0.2.2-rc.5:packages/client/gateway/src/client/index.ts` 与 plugin-manager 源码，确认零参签名无隐藏形参）；fallback 形态：先 `listBundles({})` 捕 arity 错回退 `listBundles()`，均包在既有 try/catch 内（warn-only 语义不变）。
- 验收：① tests/client.test.js 新增双形态脚本用例（零参签名 mock + 单参严格 mock 两路各一，断言通道行为）；② 既有 disable handover 用例组绿；③ `pnpm test` 全量绿；④ 沙箱双 profile 冒烟（0.3.x 与 0.2.2-rc.5 禁用/启用，控制台无 arity warn）——本项在 D9 执行，此处先记待验。
- 裁定引用：ruling-record ⑥ Top4 / R2 / 裁定 10；dev-plan D2。
- 证据落位：tb-exec-log.md D2 节 + git diff。
