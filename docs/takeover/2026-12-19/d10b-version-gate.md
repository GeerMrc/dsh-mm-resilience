# D10b 版本门审核报告（pre-push 清单：八阻断 + 二软 + 四方一致四命令）

- 对象仓 / 分支 / HEAD：`/Volumes/IPFSJK/Zcode/dsh-mm-resilience` / `fix/host-0.3-adaptation` / `f0916772975c1c36307cc9c84a10fa48ecbd58e7`
- 审核日 / 审核者：2026-12-19 / 独立版本门审核 Agent（全新上下文，未参与执行；禁执行者自审纪律）
- 依据正本：`~/.zcode/skills/dsh-plugin-dev/references/versioning.md` §5（八阻断 1–7+10、软项 8–9）+ SKILL.md 四方一致四命令；裁定档案：本目录 `ruling-record.md`（0a/0b/0c 已裁 + 待追认默认值）
- 审核形态：只读命令 + 网络查询（npm view 显式 `--registry https://registry.npmjs.org`）；未改动任何仓内既有文件（本报告为指定产出新文件）

## 逐项核对表

| # | 项 | 判定 | 证据 |
| --- | --- | --- | --- |
| 1 | 四方版本一致 | **通过** | `package.json` version=`0.0.4`；CHANGELOG 最新条目 `## 0.0.4（2026-12-19）`（第 7 行）；tag 计划 `v0.0.4` 尚未打（见 #4）；`npm view dsh-mm-resilience versions --json --registry https://registry.npmjs.org` → `["0.0.0-stage","0.0.1","0.0.2","0.0.3"]` 无 0.0.4（exit 0） |
| 2 | bump 类型合规（patch） | **通过** | 0.0.3→0.0.4 = patch。批内容 12 笔提交全部 `fix`/`chore(takeover)`/`test`/`docs`/`release` 型，**零 feat**；package.json 批内 diff = 声明面（peer dsh-llm 上界 `<0.3.0`→`<0.4.0`、engines.dsh 新增双声明 `>=0.2.0-rc.1 <0.4.0`、devDeps 对齐 0.3.0-rc.1 线、dsh-client-store 死钉出清、scripts/loader 迁移）+ 产品代码为机械迁移（register 四挂点迁移、listBundles 双形态 fallback、kind 改名、name export、空 catch 补名）；description 未变（diff 中为上下文行）、无默认值翻转、无新配置项。§1b 判据表行 2「含机械性产品代码迁移（用户可感知行为不变）= patch」成立；判据锚「用户可感知功能面无变化」成立；两读取 patch 一致。裁定 0c 判据行引用复核成立 |
| 3 | bug 条目四要素 + 日期 | **通过** | CHANGELOG 0.0.4 节内四词计数：现象 3 / 根因 2 / 修复 2 / 预防 2（第三处「现象」为条目顶层定夺框首要素）。**register 块**：现象——`ctx.tools.register(def,{when})` 二参静默失效；根因——tool-registry-roots v0.2.3-alpha.2 单参签名；修复——迁移 AgentToolRegistry 四挂点 + 0.2 线 feature-detect 回退；预防——非多模态路由负面用例入 tool.test.js——四要素齐。**listBundles 块**：现象——0.3.x 无参抛 arity 错、交还通道退化 warn-only；根因——0.2 零参与 0.3 单参签名分叉；修复——双尝试 fallback；预防——client.test.js 双形态 fake 用例 + 沙箱三线冒烟——四要素齐。日期 `2026-12-19` 正确（审核当日） |
| 4 | 工作区干净 / tag 未打 / 推送顺序 | **阻断（1 子项）** | `git status --short` 有一项：` M docs/takeover/2026-12-19/tb-exec-log.md`（追加的 `## D9` 沙箱三线验证日志，未提交）——超出「仅允许 dist-artifacts 未追踪或空」口径。其余子项过：tag 未打（`git tag -l` 仅 v0.0.1/v0.0.2/v0.0.3；`git rev-parse v0.0.4^{commit}` exit 128）；dist-artifacts/ 已被 `.gitignore:5` 忽略（status 本就干净面合规）；推送顺序计划在档 = **先 main 后 tag**（远端 HEAD `bdd15bd` == 本地 main == merge-base，main 推送为 fast-forward 12 笔，无需 force） |
| 5 | release.yml 无未提交修改 + TP 离线面 | **通过（TP 实态留用户终审）** | `git diff HEAD -- .github/workflows/` 为空；release.yml 含 `permissions: id-token: write`（第 7 行，OIDC trusted publishing）与 `npm install -g npm@11` 步（第 31 行，注释言明 OIDC 需 ≥11.5.1）；publish 步显式 `--registry https://registry.npmjs.org`；preflight 白名单门位于 GitHub Release/publish 副作用之前。**TP 配置实态（npmjs 网页面 2 天窗/配置有效性）不在本门可达面——留用户终审（D10c）确认** |
| 6 | tarball 面（preflight） | **通过** | dist-artifacts 在档：`node scripts/release-preflight.mjs --tarball dist-artifacts/dsh-mm-resilience-0.0.4.tgz` → `tarball ok`，exit 0。附深度核：tarball 内 package.json version=0.0.4；18 files 与 files 白名单一致（src/client/locale/cordis.patch.yml/README/CHANGELOG/docs/plugin-page.{zh,en}.md——治理文档未入包）；**18 个打包文件与 f091677 提交内容逐字节一致**（git cat-file 逐文件 diff，零 NOT-IN-COMMIT / 零 CONTENT-DIFF）——未提交的 tb-exec-log.md 修改不在打包面，不污染 tarball |
| 7 | peer range 覆盖 + 文案对账 + 无弃线 | **通过** | peer `@deepseek-ai/dsh-llm` 与 `engines.dsh` 双声明同笔 `>=0.2.0-rc.1 <0.4.0`。semver 双值断言（includePrerelease，semver@7.8.5 实跑）：`0.3.0-rc.1 satisfies = true`、`0.3.0 satisfies = true`——两断言全过（附：0.3.0-rc.4 / 0.2.2-rc.5 / 0.2.0-rc.1 亦覆盖，0.4.0 stable 排除；includePrerelease 标准语义下 0.2.0 stable 纳入、0.4.0-rc.1 纳入——属该旗标既定语义边角，非本门断言项）。双语卡兼容句在两张卡第 19 行：zh「兼容 DSH 0.2.2–0.3.x（v0.0.4 起）」/ en「Compatible with DSH 0.2.2–0.3.x (since v0.0.4).」——卡面区间（0.2.2–0.3.x）⊂ peer 区间（0.2.0-rc.1–<0.4.0），为实证线的保守子集，无超claim。**下界未动**：peer 下界 0.2.0-rc.1 与 0.0.3 期相同 = 无弃线；CHANGELOG 0.0.4 条目第 12 行声明在档：「**下界保留，双线兼容承诺不变，无弃线**；上界扩域覆盖 0.3.x 全线」 |
| 8 | 链接活性（软项） | **通过** | `git ls-remote https://github.com/GeerMrc/dsh-mm-resilience HEAD` → **exit 0**，返回 `bdd15bd…`（仓库存在且可达；homepage/bugs 拼写人工面维持既有结论） |
| 9 | 宿主线数值巧合（软项） | **通过（无撞号，声明义务已载）** | 插件 0.0.4 major.minor = 0.0 ≠ 宿主 0.3（0.3.x 线）——无周期性撞号；第 9 项声明义务由裁定 0c 行承载（「插件 0.0.4 与宿主 0.3.x 无 major.minor 撞号」）。preflight tag 面自跑 `node scripts/release-preflight.mjs v0.0.4` → `ok — dsh-mm-resilience@0.0.4 (v0.0.4)`，exit 0——撞号/重号红旗均未触发 |
| 10 | 仓内历史版本号占用 | **通过** | `git log --all --oneline \| grep -F "0.0.4"` 仅 1 命中 = 本次 release 提交 f091677 自身；commit 全文 grep（--grep="0.0.4"）同。CHANGELOG 全文 `grep -n "0\.0\.4"` 2 命中：第 7 行 = 本次条目标题；**第 162 行** = 0.0.1 历史散文中引用**外部包** `dsh-subagent-plus 0.0.4 实物`（开发期证据引用，非本包版本占用）——逐条过目结论：良性，非重号。机械半边：preflight tag 面 CHANGELOG `## ` 标题去重绿 |
| 11 | 四方一致四命令 | **通过（tag 按待打口径）** | ① `git ls-remote --tags origin` → 仅 `v0.0.1`(4c028f8)/`v0.0.2`(cd05f47)/`v0.0.3`(bdd15bd)，**远端无 v0.0.4**；② `git rev-parse v0.0.4^{commit}` → exit 128（tag 未打；**待打于 f091677**——versioning §4「tag 打在发布提交上」）；③ npm versions 无 0.0.4（同 #1）；④ package.json 0.0.4 == CHANGELOG 0.0.4 == tag 计划值 v0.0.4 三方对齐，且 version+CHANGELOG+README 事实句同笔于 f091677（`release(dsh-mm-resilience): v0.0.4`，3 files：CHANGELOG.md +14 / README.md 2+/2- / package.json version 行） |
| 12 | 分支合并计划（附核） | **结论：逐笔保留，fast-forward，禁 squash** | `main..fix/host-0.3-adaptation` 共 **12 笔**（b143ae4 → f091677：4×fix + 5×chore(takeover) + 1×test + 1×docs + 1×release）；merge-base == 本地 main == 远端 main HEAD（bdd15bd）→ **fast-forward 可行**。仓史既有形态 = 逐笔常规提交（0.0.1–0.0.3 史：`release(v0.0.3)`、`fix(publish)`、`docs(patterns)` 等逐笔在档）。决定性理由：**CHANGELOG 0.0.4 条目引用提交号**（「八笔整改提交 b143ae4…aabf5c2」），squash 会打散全部提交号引用、使 CHANGELOG 溯源断链；且每笔已过独立门（R2 终态四步证据 + D9 三线沙箱）。versioning §2 的 squash merge 纪律为通用功能分支缺省值，本批因「CHANGELOG 引用提交号 + 逐笔门证据」被覆盖——按 §2「历史形态须用户确认」口径，此结论提交用户终审追认 |

## 软项与标注汇总

- **TP（Trusted Publisher）2 天窗/配置有效性**：离线可达面（release.yml `id-token: write` + `npm@11` + 显式 registry）全过；npmjs 网页面配置实态不在本门可达面——**留用户终审（D10c）确认**。
- **撞号软项**：无撞号（0.0 ≠ 0.3），preflight tag 面实证无红旗；声明义务由裁定 0c 行承载。
- **semver 边角注记**（非门项）：`includePrerelease: true` 下 0.2.0 stable 被纳（0.2.0 > 0.2.0-rc.1，语义正确）、0.4.0-rc.1 亦被纳（`<0.4.0` 比较器在该旗标下放行同版预发）——若他日需排除 0.4 预发，须收紧上界写法；本批双值断言（0.3.0-rc.1 / 0.3.0）不受影响。

## 阻断项与整改路径

**唯一阻断：#4 工作区非干净子项**——`docs/takeover/2026-12-19/tb-exec-log.md` 存在未提交修改（`## D9` 沙箱三线验证日志追加，含泄漏事件四要素留档与清理记录，内容为合规过程证据）。

整改路径（供用户终审选择）：

1. 将该日志以 `chore(takeover): append D9 sandbox three-line verification log` 提交（落 f091677 之上；治理档案随批归档，与 1211a4c 同型）；
2. tag `v0.0.4` 仍打于 **f091677**（发布提交，versioning §4），不随日志提交移动；
3. 推送顺序：`git push origin fix/host-0.3-adaptation:main`（fast-forward）→ `git tag -a v0.0.4 f091677 -m "…"` → `git push origin v0.0.4`（annotated tag，versioning §3）。

## 总判定

**阻断（1 项可即时整改）**——12 项中 11 项通过；唯一阻断为工作区非干净（tb-exec-log.md 未提交 D9 日志），属过程证据未归档，非版本一致性问题；版本四方一致四命令全绿、tarball 与发布提交逐字节一致、preflight 双面（tag 面 + tarball 面）exit 0。整改（一笔 chore(takeover) 提交）完成后即达「版本门通过，待用户终审」态。

- 版本门通过的前置条件：上述整改路径 1 落实。
- 用户终审（D10c）面：TP 配置实态确认、12 笔逐笔保留合并口径追认、待追认裁定 11 项（ruling-record 表）逐项追认、GUI 面验证（D9 未验项）。
