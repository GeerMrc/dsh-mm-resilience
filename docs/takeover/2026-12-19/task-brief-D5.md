# ① 任务书 D5 — typecheck 落地（纯 JS 仓路 B checkJs）

- 任务名 / 仓 / 日期：检查故事补齐 / dsh-mm-resilience / 2026-12-19
- 目标：按 legacy-audit §1 纯 JS 仓路 B 最小检查面：根 `tsconfig.json`（allowJs+checkJs+noEmit+strict+target/lib es2023+module/moduleResolution nodenext+skipLibCheck+types:["node"]，include 罩 src/client/tests）；devDeps 补 `@types/node`（typescript 已在）；scripts 加 `"typecheck": "tsc --noEmit"`；F3：评估 tests 脚本 `node --loader` → `node --import` 迁移（若 stub-css-loader 兼容 import 形态则同批迁移， ExperimentalWarning 消除；不兼容则记挂账）。
- 验收：① `pnpm typecheck` exit 0（存量隐式 any 导出逐个补 JSDoc `@type`/`@param` 标注，不降 strict、不加豁免 blanket）；② `pnpm test` 照绿；③ 若迁移 --import：测试输出无 ExperimentalWarning 且 83+ 用例计数不变。
- 裁定引用：ruling-record 裁定 13（待追认默认值）/ CG-08 / F3；dev-plan D5。
- 证据落位：tb-exec-log.md D5 节 + typecheck 首跑红→修→绿记录（红项清单=债务清点）。
