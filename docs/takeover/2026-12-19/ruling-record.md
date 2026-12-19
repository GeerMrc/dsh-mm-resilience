# 裁定记录（阶段 6 · 用户裁定）— dsh-mm-resilience 接管 2026-12-19

- 对象仓 / 裁定日：`/Volumes/IPFSJK/Zcode/dsh-mm-resilience` / 2026-12-19
- 审核会话标识：执行 T-A1–T-A5（接管编排会话 + 各独立 subagent）；交叉验证 T-A6（独立 subagent，全新上下文，结论「通过」+ 清单外 F1–F5）
- 输入报告：`docs/takeover/2026-12-19/takeover-report.md`（⑥；待裁定项 11 条 + 交叉验证归并 F1–F5）

## 已裁项（真实用户批准在档）

| # | 项 | 结论 | 依据 |
| --- | --- | --- | --- |
| 0a | 目标宿主三选（跨线态必裁） | **A 适配 0.3 线** | 2026-12-19 执行计划批准（AskUserQuestion 实答 + ExitPlanMode 批复） |
| 0b | 本批范围与版本位 | **适配+标准化治理，patch 0.0.4**；功能增强列新能力段另批走 SPEC 门 | 同上 |
| 0c | 版本号 0.0.4 判据 | versioning §1b 行：「纯声明/依赖面 + 机械性产品代码迁移」= patch；插件 0.0.4 与宿主 0.3.x **无 major.minor 撞号**（0.0 ≠ 0.3，第 9 项软项声明义务自然满足）；0.0.4 在本仓 CHANGELOG/git 史零占用（T-A6 干净面） | 计划批准 + §1b 判据表 |

## 待追认项（AskUserQuestion 未获答复——按 SKILL 纪律「默认建议获批 = 默认起草待追认，不构成逐项裁定」执行；**T-B6 发布门用户终审时合并提请逐项追认**，追认前一切不可逆动作锁定）

> **2026-12-19 D10c 终审问询记录**：合并问询单（13 项追认 + 发布批准 + TP 旁证 + GUI 时点）于 D10b 版本门通过后发出，**未获答复**（同日早前 T-A7 问询单亦未获答复）。处置：发布链（推 main / 打 tag / OIDC publish / 生产首装）**全部锁定**，分支 fix/host-0.3-adaptation 保持本地（HEAD 806dda5，release 提交 f091677，13 笔全过独立审核门）；待追认各项维持「已按默认值执行、状态待追认」。用户答复后：追认 → 解锁发布链；翻项 → 按翻项性质回滚或挂下批后重走对应门。

| # | 裁定项 | 选项 A | 选项 B | 状态 | 依据 / 备注 |
| --- | --- | --- | --- | --- | --- |
| 1 | CG-12 source kind 改名 | 随适配 PR 改名 `mm-resilience-image-archive`（R8：历史日志两族 kind 并存，渲染均折叠行无破损；CHANGELOG 记迁移） | ADR 记录有意偏离 | **A（待追认）** | 正本前缀纪律 <插件id>-；改名越晚扩散面越大 |
| 2 | CG-16 host 中文文案三簇 | 记录接受+披露（①同官方工具中文描述同态；②注入时定语；③机制不可后补） | 逐簇 locale 化（③不可后补、①宿主无 locale 解析——部分机制不成立，需 SPEC） | **A=记录接受（待追认）** | ② locale 切 prompt 增强已列新能力段 |
| 3 | CG-09 tgz 出库 + F2 死钉出清 | `git rm --cached` 两 tarball + `.gitignore` 加 `*.tgz`；**dsh-client-store 死钉移除**（F2：全仓零消费、拖 react18/zustand 入 dev lockfile） | 维持现状 | **A（待追认）** | legacy-audit git 健康面口径；F2 修正 CG-07 修法为出清 |
| 4 | CG-06 pretest 修法 | 改路径 `src/client/settings-form/form-model.ts` 与 devDep 升级同 PR | vendor 仓内副本 | **A（待追认）** | 保留真模型复现台对 0.3 线对账价值 |
| 5 | CG-11 ci.yml 补装 | install --frozen-lockfile → typecheck → test；node 22 | 不装 | **A（待追认）** | 适配期回归门；与 release.yml 无双管线冲突 |
| 6 | release-preflight 补装 | 复制模板 scripts/release-preflight.mjs + 接进 release.yml tarball 白名单步 | 不补 | **A（待追认）** | 低成本机械门；既有门序人工审计已合规 |
| 7 | 契约测试形态 | node:test 剥壳（模板契约断言剥为 node:test 用例并入现有套件） | vitest 双套 / 不补装 | **A（待追认）** | 仓已有 83 用例 node:test 栈 + contract.test.js 已锁 locale meta 面 |
| 8 | CG-14/15+F4 文档事实修正 | README 版本纪律段/CHANGELOG 头部/阶段指针/「0.0.1 未发布」标题随批修正 | 挂账 | **A（待追认）** | P3 小修；功能声明失真 0 项不动 |
| 9 | CG-10+F1 空 catch 补名 | 4 处（tool.js:105、tool.js:59、describe.js:48、client/index.js:141）补 err 名+理由 | 挂账 | **A（待追认）** | DSH「空 catch names the error」纪律 |
| 10 | CG-04/05 peer 下界 | 保留双线 `>=0.2.0-rc.1 <0.4.0` + engines.dsh 同 range 双声明 | 抬 0.3 下界 | **A=保留双线（待追认）** | 与 0a 预裁口径、R2 双形态修法一致 |
| 11 | CG-13 name export 补齐 | `export const name = 'dsh-mm-resilience'`（一行） | ADR 偏离 | **A（待追认）** | plugin-contract §1 function 形态 named 集含 name |
| 12 | F5 挂载 console.info | watchlist 观察项（不随批） | 随批降噪 | **A=watchlist（待追认）** | 生产日志面，非破损 |
| 13 | F3 `node --loader` 弃用面 | 随 CG-08 typecheck 落地同批评估迁移 `--import` 形态（若 node:test 兼容） | 挂账 | **A（待追认）** | v22 实跑 ExperimentalWarning，非阻断 |

- **只读纪律解除白名单**（据 0a/0b 已裁 + 上表待追认默认值；追认翻项时白名单随之修订）：`src/**`（register 迁移/kind 改名/空 catch/name export/listBundles fallback）、`client/index.js`、`package.json`（peer/engines/devDeps/scripts/pretest）、`pnpm-lock.yaml`、`tests/**`（契约剥壳+断言更新）、`tsconfig.json`（新建，checkJs）、`.github/workflows/`（ci.yml 新增、release.yml 接 preflight）、`scripts/release-preflight.mjs`（新增）、`.gitignore`（*.tgz）、git 索引（两 tgz 出库）、`README.md`、`CHANGELOG.md`（裁定补记行 + 0.0.4 条目）、`docs/plugin-page.{zh,en}.md`（兼容句）。未列路径仍只读。
- **白名单伴生追加行**（takeover-review 阶段 6 口径——小伴生改动注明因果与所涉路径）：D3 执行中发现 F2「dsh-client-store 全仓零消费」的 grep 面未覆盖 pretest 传递链（官方 form-model 两线均以值导入其 `createSnapshotStore`，移除死钉后 pretest TS2307 红）。伴生改动：`tests/stubs/dsh-client-store.d.ts` + `tests/stubs/dsh-client-store.js` 新增（ambient 声明 + loader 前置重定向，sync-flush 语义按官方源锚移植）+ `tests/stub-css-loader.mjs` 重定向段——路径在 `tests/**` 白名单内，因果与官方源锚记录于 tb-exec-log.md ## D3 节，待 R2 审核确认。
- **观察项**（非阻断，R2 评估）：devDep cordis 保持 4.1.0 现值副本时，0.3.0-rc.1 client 两包 peer `cordis@~4.2.0` 报 unmet warning——是否对齐 4.2.0（类型面）由 R2 给结论。
- 豁免 revoke 计划：不适用（0a = A 适配案，无豁免通道使用）。
- 维持现状/挂账项回写：无（全部按默认起草待追认执行；#12 F5 为 watchlist）。
- 挂账项处置：F5 → watchlist（触发：下次 client 改版或用户令）；责任方=仓维护者，回看节点=T-B7 复盘。
- 整改终态达成：**2026-12-19 达成**（R2 审核门通过）——四步证据：① 初筛归零：legacy-diagnose 复跑 9 findings，原 14 条逐条三态对账（8 已修引提交号 / 4 有意偏离或挂账有据 / 2 人工面已核），新 P0/P1/P2 = 0（`r2-review-d3d8.md` 步1 节）；② 补装验证全绿：D6 契约 5/5 + D7 pack 18 files / preflight exit 0（同报告步2）；③ 门序绿：typecheck exit 0 + test 104/104 + ExperimentalWarning 0，build 步按纯 JS 仓形态记「不适用——无构建链，原文 client」（步3）；④ 工作树干净 + lockfile 同步（frozen install "Already up to date"、--lockfile-only 无失同步段）（步4）。附：B7 观察项已裁——cordis devDep 升 4.2.0（rc.1 线 vendored 精确值），typecheck+test 复绿。

---

## 追认处置表（D10c 终审配套——逐项「追认/翻项」的可执行路径）

**通则**：追认 → 该项无动作（默认值已执行且过审），仅状态翻「已追认」；**全部 13 项有结论后发布链解锁**。翻项 → 按下表「翻项处置」执行，涉代码回滚的项须重跑对应验证面后再回终审。

| # | 项（默认=已执行） | 翻项处置（若不追认） | 处置后须重过的验证面 |
| --- | --- | --- | --- |
| 1 | kind 改名（已落 b143ae4 后续 576731e） | 回滚改名：git revert 相关 hunk（src/blocks.js + 8 测试断言 + docs 4 处）+ 落 ADR 记录有意偏离 | blocks/entry/integration 测试组 + preflight |
| 2 | 中文文案三簇记录接受 | 翻为 locale 化 → 转入 SPEC 门 N1 流（不直接动手） | SPEC 门自持 |
| 3 | tgz 出库 + store 死钉出清 | 恢复 git 追踪（`git add` 两 tgz）+ devDep 回补——**不建议**（F2 实证死钉） | install/test |
| 4 | pretest 改路径 | 改回旧路径即红（0.3 布局下不存在）——不可行；仅可改 vendor 仓内副本形态 | repro-form-model 全组 |
| 5 | ci.yml 已装 | 删文件即可 | — |
| 6 | preflight 已装并接入 | 摘 release.yml 插入步 + 删脚本 | release 演练 |
| 7 | 契约断言已入 node:test | 删 tests/contract-patch.test.js | test 计数回 99 |
| 8 | 文档事实修正已落 | git revert db80520 | — |
| 9 | 空 catch 补名 4 处 | git revert 对应 hunk | typecheck |
| 10 | peer 双线保留 | 抬下界至 0.3 → listBundles 可简化单形态 + R2 双 profile 验收减半；**须重走 D3 声明面 + D9 旧线通道作废** | D3+D9 面全重跑 |
| 11 | name export 已补 | git revert 一行 | entry 测试 |
| 12 | console.info watchlist | 升为随批降噪 → 一行改动 + client.test 补断言 | client 测试组 |
| 13 | `--import` 迁移已落 | 回滚 `--loader` 形态（双文件合一）——ExperimentalWarning 回归 | test 全量 |

**发布链解锁后的执行序列**（逐命令，先 main 后 tag）：
1. `git push origin main`（fast-forward，远端 HEAD == 本地 main 旧位，13+1 笔逐笔保留——禁 squash：CHANGELOG 0.0.4 引用 b143ae4…aabf5c2 内部提交号）
2. `git tag -a v0.0.4 -m "v0.0.4 — DSH 0.3-line adaptation and takeover governance" f091677`
3. `git push origin v0.0.4` → release.yml OIDC 自动发布（test → pack → preflight 白名单门 → GitHub Release → npm publish）
4. 三验：`npm view dsh-mm-resilience versions --registry https://registry.npmjs.org` 出 0.0.4 ／ `dist.shasum` 与本地 tarball 一致 ／ GitHub Release 在档
5. 生产首装 0.0.4（`<dsh> plugin --profile <目标> add dsh-mm-resilience`）+ GUI 面逐项验证（插件页详情非 README 回退／设置卡渲染保存恢复／开关对称／历史会话两族 kind 并存渲染）

---

## E2E 实测门（2026-12-19 用户裁定新增——发布前置门）

**用户原话要旨**：发布前先本地包真机实测——路径 A「安装到宿主桌面客户端，用户做多模态实测，发 session 日志审核」/ 路径 B「基于生产配置+用户指定多模态模型，编排侧 web 测试端口实测」；可另给人工测试清单回收结果审核。

**门序修正**（覆盖「发布链解锁后的执行序列」的时序——命令序列本身不变）：
追认 13 项 → **E2E 实测门**（A/B 至少一路绿）→ 推 main → tag v0.0.4 → OIDC → 三验 → 生产转正。
原「生产首装随 D10 发布后」的偏离记录就此作废，回归 host-upgrade §6 步 4 正序。

**约束如实披露**：`desktop` profile 受 Electron 独管（CLI `--profile desktop` 专属报错，M16 在档）——路径 A 的桌面客户端安装须经 GUI Plugin Manager（本地包支持面待实测）或以自定义 profile + web UI 同栈实测替代（本插件 client platform='web'，web 栈与桌面内嵌同源）；用户日常 desktop profile 的 0.0.4 转正可在发布后经 GUI 装 npm 正式版。

> **2026-12-19 追认落定（用户实答）**：用户回复「追认」——**13 项待追认全部追认**（#1–#13 状态翻「已追认」，各行的默认执行即为终态）。同批输入：E2E 实测门双路（A 手动 + B 自动）；多模态模型「SZ Qwen3.8-27B-FP8 或 HH Qwen3.8-27B-FP8 均可（key 当前配置桌面客户端可用）」；**生产配置端测试验证后清理掉**（测试 profile 与一切生产侧测试痕迹用毕即删）。发布链解锁条件更新为：**E2E 门（A/B 至少一路绿，目标双路）+ 清理完成** → 推 main → tag。
