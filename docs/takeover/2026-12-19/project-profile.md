# ② 项目概况（阶段 1）— dsh-mm-resilience 接管 2026-12-19

<!-- 来源命令写在每行末尾；机械项直接抄初筛输出 -->

- 项目名 / 包名 / 版本：`dsh-mm-resilience@0.0.3`（`package.json` name@version）
- dsh CLI 入口：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（`ls "/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"` 存在）
- 宿主版本 / 能否安装：`0.3.0-rc.1`（`CFBundleShortVersionString`，plist 直读）；能否安装：**可装（准入面）**——peer `@deepseek-ai/dsh-llm >=0.2.0-rc.1 <0.3.0` 为显式区间，includePrerelease 语义下 rc 宿主放行（host-upgrade §2 封顶形态表实测五组同型）；**DSH 0.3.0 stable 发布当日即拒装**（形态 B·显式区间到期型）；激活面断代未核（见 breakage 扫描）
- 测试基线：通过 **83** / 失败 **0** / 耗时 ~0.8s（含 pretest tsc）；归因：**基线可复现**——干净 clone 一次全绿，与仓自述一致；无「需先 build」、无缺陷项（T-A2 clone 规程：nvm node v22.23.2 + 宿主内嵌 pnpm.cjs（项目内自切换 v10.11.0）× `--frozen-lockfile`；shell 默认 node v20.18.3 不可用——pnpm 11 依赖 `node:sqlite`，环境错配症状与 MAINTENANCE M14/L20 同型，测试解释器须 ≥22.19；pretest 耦合路径在 0.2.2-rc.5 线真实存在，链条闭合——断代点在升 0.3.0-rc.1 后的布局迁移，见 breakage 扫描）
- 初筛 findings 计数：P0 **0** / P1 **2** / P2 **5** / P3 **1** / review **6**，合计 14（`legacy-diagnose.mjs --root` 本机 0.3.0-rc.1 与 `--host 0.3.0-rc.4` 双跑 **findings 完全一致**，diff 零差异——两版本视角均无 P0 机械检出；明细：P1 compat〔peers 无 devDeps 副本〕+ P1 migration〔双参 `ctx.tools.register(x,{…})` @ src/index.js:53〕+ P2 compat×2〔devDeps 钉旧线/dsh-client-* 混用〕+ P2 engineering×2〔原文 client 无标准脚本/pretest 编译依赖内部源〕+ P2 git〔.tgz 构建产物入库〕+ P3〔空 catch ×1〕+ review×6；JSON 存 `/tmp/mmrr-diagnose-rc{1,4}.json`，裁定后随整改终态门归档入 `docs/takeover/2026-12-19/`）
- 入口与形态：`exports["."] → ./src/index.js`；function 形态（named export `apply`/`inject`/`Config`，`inject = ['llm', 'tools']`）；client 半区 = 原文提交 classic-script factory（`exports["./client"] → ./client/index.js`，无构建链）
- 能力面：插件页详细介绍 **有**（`docs/plugin-page.{zh,en}.md` + `locale/{zh,en}.json` `meta.detail`）；设置页设置表单 **有**（slot `plugins.bundle.config`，`SettingsForm`/`SettingsValueField` 官方组件，控制器 apply() 层创建）；通用 UI 注入 **无**（无侧栏/面板类 slot）
- 技能基线自检：宿主实测 `0.3.0-rc.1` / 生态 dist-tags 快照（2026-12-19 取）：`@deepseek-ai/dsh-llm` latest=0.0.1-rc.1 / alpha=0.3.0-alpha.1 / **next=0.3.0-rc.4**；`dsh-mm-resilience` latest=0.0.3 / 走-拦判定：**走**（实测宿主 0.3.0-rc.1 ≤ 基线上界 0.3.0-rc.1 → 基线适用直接走；`next=0.3.0-rc.4` 为生态漂移注记，不阻断）
- 基线三态（同线/跨线/豁免过渡）：**跨线（适配型接管——先适配后标准化）**（takeover-review 第 0 步三态分流表；目标宿主已裁定 = **A 适配 0.3 线**，随 2026-12-19 执行计划批准落档）
- 发布自动化：`.github/workflows/release.yml` 一件（trigger `push: tags: ['v*']`，OIDC trusted publishing，含 npm@11 升级步；v0.0.3 已全自动发布成功）；**无 ci.yml**（push/PR 无 CI）
- 三仓版本线：本地 `0.0.3` / tag `v0.0.1, v0.0.2, v0.0.3`（v0.0.3 = HEAD bdd15bd） / npm `0.0.3`（latest）——**三方对齐**（`git tag -l`; `npm view dsh-mm-resilience versions --registry https://registry.npmjs.org`）
- 初筛 findings 计数（明细行见上）；机械初筛 JSON 复份见 `diagnose-rc1.json` / `diagnose-rc4.json`（同目录，T-A1 落档）
