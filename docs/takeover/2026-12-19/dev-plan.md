# ⑦ 接管开发计划（阶段 7）— dsh-mm-resilience v0.0.4 适配+标准化批

- 仓 / 编制日 / 编制 Agent：`/Volumes/IPFSJK/Zcode/dsh-mm-resilience` / 2026-12-19 / 接管编排会话
- 依据：`takeover-report.md`（⑥）+ `ruling-record.md`（0a/0b 已裁 + #1–#13 待追认默认值）+ `../../upgrade/2026-12-19-breakage.md`
- 整改段收口判据：整改终态门（四步全过：初筛归零+核销台账 / 补装验证全绿 / typecheck+test 门序绿〔build 步按纯 JS 仓形态记「不适用」〕 / 工作树干净+lockfile 提交）
- 新能力段 SPEC 门：无（本批无新能力——增强诉求列下表尾「新能力候补」段，均需另批 SPEC 门）

## 整改任务表

| # | 任务 | 类型 | 验收 | 依赖 | 裁定引用 |
| --- | --- | --- | --- | --- | --- |
| D1 | **P1 register 迁移**：`ctx.tools.register(def,{when})` → `AgentToolRegistry.include()/set(agent,names)` 四挂点（agent/created、条件输入、agent-preset/selected、加载时 agents.list() 全量）；execute 内路由门保留为第二道闸 | 整改 | tool.test.js when/execute 全组更新后绿；**非多模态路由负面用例**（工具不可见）+ 多模态正面用例绿；entry.test.js 接线用例绿 | — | ⑥ Top1 / R1 |
| D2 | **listBundles 双形态 fallback**：client/index.js:306 先 `listBundles({})` 捕 arity 错回退 `listBundles()`（或版本门分支；动手前补核 0.2 线 descriptor 形参） | 整改 | client.test.js 双形态脚本用例（零参签名 mock + 单参严格 mock 两路都绿）；沙箱 0.3.x + 0.2.2-rc.5 双 profile 禁用/启用冒烟无 arity warn | — | ⑥ Top4 / R2 / 裁定 10 |
| D3 | **声明面同笔**：peer dsh-llm `>=0.2.0-rc.1 <0.4.0` + `engines.dsh` 同 range 双声明；devDeps：cordis 补 4.1.0 副本、dsh-llm 补 0.3.0-rc.1 副本、ui-primitives/ui-settings 升 0.3.0-rc.1、**dsh-client-store 移除**（死钉）；pretest 路径改 `src/client/settings-form/form-model.ts`；plugin-page 双语卡加「兼容 DSH 0.2.2–0.3.x」句 | 整改 | semver 双值断言（rc.1+stable 0.3.0 satisfies 绿）；`pnpm install` 后 `pnpm test` 83+ 用例绿（repro 断言按 0.3.x 官方行为更新则 PR 内说明）；`npm pack --dry-run` 白名单含 plugin-page/locale | D1+D2 沙箱验证后 | 裁定 3/4/10 / CG-01/04/05/06/07 |
| D4 | **代码微修包**：kind 改名 `mm-resilience-image-archive`（blocks.js:99 + 全部引用/测试）；name export 补齐；空 catch 4 处补 err 名 | 整改 | blocks/tool/describe/client 相关测试更新后绿；grep 零残留旧 kind | — | 裁定 1/9/11 |
| D5 | **typecheck 落地（纯 JS 路 B）**：tsconfig { allowJs, checkJs, noEmit, strict, target/lib es2023, module/moduleResolution nodenext, skipLibCheck, types:["node"] } + typescript/@types/node devDeps + `typecheck` script；F3 评估 `--loader`→`--import` 迁移 | 整改 | `pnpm typecheck` 绿（存量隐式 any 逐个 JSDoc 标注，不降 strict）；`pnpm test` 照绿 | D3 | 裁定 13 / CG-08 / F3 |
| D6 | **契约测试剥壳**：模板 package-meta/patch 契约断言剥为 node:test 用例并入 tests/（patch 三断言：insert 信封 / disabled 仅 ui-settings-* / 三腿一致） | 整改 | `pnpm test` 新用例绿；红路自证（临时删 insert 行断言红→还原） | — | 裁定 7 |
| D7 | **CI/preflight 补装**：`.github/workflows/ci.yml`（install→typecheck→test，node 22）；`scripts/release-preflight.mjs` 复制 + release.yml 接 tarball 白名单步；两 tgz 出库 + `.gitignore` 加 `*.tgz` | 整改 | ci.yml 本地等效命令序绿；`node scripts/release-preflight.mjs --tarball <pack>` 绿；`git ls-files '*.tgz'` 空 | D5 | 裁定 3/5/6 / CG-09/11 |
| D8 | **文档修正包**：README 版本纪律段/阶段指针、CHANGELOG 头部句+「0.0.1 未发布」标题、README 配置样例键对账确认（三键真实） | 整改 | 文档对账复核（声明句↔判定物）零失真；F4 标题修正 | — | 裁定 8 / CG-14/15 |
| D9 | **沙箱+生产验证**（host-upgrade 步 3/4）：DSH_HOME 隔离 pack→add→dump 断言→boot 零 warning→插件页/设置卡/开关对称冒烟；rc.4 目标线 CLI 通道同规程；生产 profile 重装+持久化回读 | 整改 | 三件套实录+dump 断言+双 profile（0.3.x+0.2.2-rc.5）listBundles 冒烟；泄漏三查 | D1–D8 | 计划 T-B2/T-B3 |
| D10 | **版本门+发布**：bump 0.0.4 + CHANGELOG 四要素条目 → 独立版本门 Agent（§5 八阻断+二软+四方一致四命令）→ preflight tag 面+tarball 面 → **用户终审（合并裁定追认）** → 先推 main 后推 tag → OIDC 发布 → 三验 | 整改 | 门清单记录+发布三验实录（npm 版本/shasum/GitHub Release） | D1–D9 | 0b/0c 已裁；发布门用户终审不可跳过 |

## 新能力候补段（本批不排期；均需 SPEC 门另批）

- CG-16② locale 切 DESCRIBE_PROMPT（host 读设置 ns 按会话语言切 prompt，缺省明示降级）
- 用户原始诉求中的功能增强面：多模态高可用增强、插件详情页增强优化等——待 `spec-brainstorm` 澄清成 SPEC 后排期
- F5 console.info 降噪（watchlist，触发：下次 client 改版）

派工：D1–D8 各开任务书（①）；D9/D10 由编排会话直接调度（沙箱/发布门属编排职责）。
