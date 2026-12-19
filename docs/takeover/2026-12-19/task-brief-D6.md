# ① 任务书 D6 — 契约测试剥壳（node:test 形态）

- 任务名 / 仓 / 日期：契约断言并入现有套件 / dsh-mm-resilience / 2026-12-19
- 目标：把 dsh-plugin-dev 模板契约面（package-meta.spec / patch.spec 三断言）剥壳为 node:test 用例并入 tests/：① patch insert 信封存在且 name==包名；② disabled 行仅限 ui-settings-*（当前空）；③ 三腿一致（patch insert name == package.json name == client 注册 id 字面量）。模板取材：`/Users/aibot/.zcode/skills/dsh-plugin-dev/templates/tests/package-meta.spec.ts` 与 `patch.spec.ts`（读出→剥壳改写，**不复制 vitest 语法**；locale meta 断言若与现有 contract.test.js 重复则不重复立例，差异面补齐即可）。
- 验收：① `pnpm test` 新用例绿；② 红路自证：临时注释 patch insert 行 → 断言红 → 还原回绿（防「空转通过」）；③ 用例计数与执行日志登记。
- 裁定引用：ruling-record 裁定 7（待追认默认值）；dev-plan D6。
- 证据落位：tb-exec-log.md D6 节 + 红路自证输出。
