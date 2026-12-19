# ① 任务书 D4 — 代码微修包（kind 改名 / name export / 空 catch）

- 任务名 / 仓 / 日期：契约与质量微修 / dsh-mm-resilience / 2026-12-19
- 目标：四项一行级微修：① source kind `mm-image-archive` → `mm-resilience-image-archive`（src/blocks.js:99 及全部引用/测试；CHANGELOG 迁移说明入 D10 条目）；② `src/index.js` 补 `export const name = 'dsh-mm-resilience'`；③ 空 catch 补 err 名 4 处（src/tool.js:105、src/tool.js:59、src/describe.js:48、client/index.js:141）——绑错误对象+一句吞错理由注释（tool.js:105 保留现有 best-effort 注释语义）。
- 验收：① `grep -rn "mm-image-archive" src/ client/ tests/` 仅余 `mm-resilience-image-archive` 前缀命中（旧裸值零残留）；② `grep -n "} catch {" src/ client/` 零命中；③ node -e 动态 import 入口断言 `name` export 存在且等于包名；④ `pnpm test` 全绿（blocks/entry 相关用例同步更新）。
- 裁定引用：ruling-record 裁定 1/9/11（待追认默认值）；dev-plan D4。
- 证据落位：tb-exec-log.md D4 节 + grep 输出。
