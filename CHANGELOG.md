# Changelog

> **四要素范围**：bug 类条目遵循四要素（现象/根因/修复/预防）；定夺/重构类条目遵循（现象/定夺/实现/锁定）——"锁定"指回归测试或结构断言，功能等同于"预防"。

本插件遵循版本纪律：升版须四方一致（本地仓 = GitHub 远端 = tag = npm）并过 release preflight 门；发布走 tag 触发的 OIDC 自动发布（v0.0.3 起全链路无手动介入）。日期为本地时区。

## 0.0.5（2026-12-21）

### 治理批：英语言面补齐 + 有意偏离 ADR + 出包散文零角括号组（治理/文档批）

- 现象：fleet 审计退役项「README 语言不对称」（README 仅中文，英文语言面缺失）；出包散文存三处历史角括号字面组（CHANGELOG 两处引用性字面 + cordis.patch.yml 注释一处），与零占位符出包门不同口径；三件工程形态（两参 register 的 0.2 线回退 / pretest 编译官方 internals / 纯 JS 直发无构建链）缺有意偏离 ADR 在档
- 改动面：新增 README.en.md（essentials 英译：插件职能与工作原理/配置速览表（config 键原样：maxImagePixels / maxDescribedPerMessage / describeConcurrency）/安装（npm 裸名 dsh-mm-resilience；发布形态 npm publish ./dist-artifacts/dsh-mm-resilience-*.tgz）/版本纪律含默认分支 main）并收录入 files 白名单（README.md 之后）；新增 docs/decisions/adr-0001-deliberate-deviations.md（三件有意偏离在档，各注明扫描器行与守护；不入 files 白名单，出包零治理文档）；三处历史角括号字面组具体化改写（官方字段路径的变量段改写为「路由键」、HTML 元素名改叙述式、host 加载器错误引文的插值段以省略号代替）——出包散文零角括号组，仓内 scripts/release-preflight.mjs 的三条 allowlist 从此零命中（保留不碍）
- 影响：零用户可感行为变更；纯文档/治理面补齐——治理批 patch（versioning §1b 同类：纯声明面 = patch）
- 验证：typecheck exit 0；suite 104/104（含 pretest tsc 门）；pnpm pack 后 tarball 内 README.en 计数=1；出包文本面角括号 grep=0；skill release-preflight 暂存态对 0.0.5 tarball exit 0；DSH_HOME 隔离安装冒烟（manifest 行在/无 skippedBundles/零 boot-warning）；独立审计批（M4）门输出另行归档

## 0.0.4（2026-12-19）

### DSH 0.3 线跨线适配 + 接管标准化治理（定夺/适配批）

- 现象：DSH 宿主线升至 0.3.0-rc.x，插件 peer 上界 `<0.3.0` 为显式区间封顶（0.3.0 stable 发布当日即拒装，形态 B）；且 0.3 线两处激活面断代未被 upgrade-guide 完全覆盖
- 定夺：接管裁定 **A 适配 0.3 线**——engines.dsh 与 peer 双声明同笔 `>=0.2.0-rc.1 <0.4.0`（**下界保留，双线兼容承诺不变，无弃线**；上界扩域覆盖 0.3.x 全线）；本批 = 适配 + 标准化治理（versioning §1b：纯声明面 + 机械迁移 = patch）
- 实现（八笔整改提交 b143ae4…aabf5c2，全档 docs/takeover/2026-12-19/）：
  - **register 双参静默失效（四要素）**：现象——`ctx.tools.register(def, { when })` 第二参在 0.3 线被静默忽略，`mm_view_image` 对非多模态路由也注册（门控丢失、加载照常，比崩溃更隐蔽）；根因——tool-registry-roots（v0.2.3-alpha.2）改单参签名；修复——迁移 AgentToolRegistry 四挂点（agent/created、session/event、agent-preset/selected、加载全量）+ 0.2 线 feature-detect 回退；预防——非多模态路由负面用例入 tool.test.js（97 用例时点）
  - **listBundles arity 断代（四要素，guide 未声明项）**：现象——`listBundles()` 无参调用在 0.3.x 抛 `expected 1 argument(s), got 0`（首现 0.3.0-alpha.1 Client 网关严格校验），桌面禁用交还通道退化为 warn-only；根因——0.2 零参与 0.3 单参两线签名分叉且单形态修法必破另一线（0.2 网关同为严格校验）；修复——双尝试 fallback（`({})` 捕 arity 错回退 `()`）；预防——client.test.js 双形态 fake 用例 + 沙箱三线冒烟（rc.1/rc.4/0.2.2-rc.5 全绿）
  - 声明面：devDeps 对齐 0.3.0-rc.1 线（client 三包 + cordis 4.2.0 = rc.1 vendored 精确值；dsh-client-store 死钉出清）；pretest 路径随 ui-primitives 布局迁移（src/ → src/client/settings-form/，真模型复现台保留）
  - **source kind 迁移说明**：注入行 `kind: mm-image-archive` → `mm-resilience-image-archive`（命名空间防撞正本口径）；历史会话日志两族 kind 并存——渲染面均为官方折叠行、未知 kind fall through，无功能破损，仅 producer 标签不一致
  - 治理面：checkJs typecheck 故事（strict 全绿）+ `--import` loader 迁移（ExperimentalWarning 清零）+ 契约断言入 node:test（104/104）+ ci.yml/preflight 发布门 + tgz 出库 + README/CHANGELOG 事实句修正
- 锁定：104/104（83 → 104，净增 21 含负面/双形态/契约面）；整改终态门四步达成（R2 门）；沙箱三线准入+激活实证（0.3.0-rc.1 / 0.3.0-rc.4 / 0.2.2-rc.5）

## 0.0.3（2026-11-23）

### 经验沉淀入版 + OIDC 激活发布

- P7 npm files 白名单陷阱 + P8 npm 全链路发布配方 沉淀入 patterns.md
- 版本-Tag-npm 三同步纪律写入 P6 跨切纪律表
- 本版本为**首个全链路 OIDC 自动发布**（tag push → CI → npm publish，无手动介入）
## 0.0.2（2026-11-23）

### files 白名单遗漏 plugin-page docs——插件页详情区报错（四要素）

- 现象：v0.0.1 npm 安装后，插件页 `dsh-mm-resilience` 详情文档区报错（`meta.detail` 指向包内不存在的文件）
- 根因：package.json `files` 白名单只列了 `src/client/locale/cordis.patch.yml/README/CHANGELOG`，遗漏了 `docs/plugin-page.{zh,en}.md`——而 `locale/zh.json` 的 `meta.detail` 指向该文件；DSH 官方规则：命名文件不存在 = 硬错（`plugin-manager/detail-unavailable`），不回退 README
- 修复：`files` 数组逐文件加入两个 plugin-page 文档（不加整个 `docs/` 目录——避免泄漏内部治理文档）；升版 v0.0.2 手动发布
- 预防：patterns.md P7 沉淀；CI `npm pack --dry-run` 后应逐步断言 `meta.detail` 目标文件在 tarball 内（待加）

## 0.0.1（2026-11-17 – 2026-11-23）

### 2026-11-23 对称接管/交还：禁用插件自动交还官方像素预算（用户定夺）

- 现象：此前禁用插件后，已写入各路由的 `requestImagePixelBudget` 覆盖行继续生效（不随禁用回滚），违背"禁用=官方接管"的对称预期
- 根因：保存时 fan-out 只写不清，禁用路径无任何交还动作
- 修复（src/handover.js + client 禁用监听，83/83 含专项+接线+桌面通道测试）：①**启用对账**——apply 时若有效像素值≠官方默认，仅为覆盖层**缺失**的路由行补写（含仅存在于用户层的模型页新增路由；显式值路由禁碰）；②**禁用交还（双通道）**——宿主侧 fiber 销毁钩子（HMR 宿主生效）+ **客户端 `plugin-manager/changed` 监听**（桌面主通道：无 HMR 宿主的 bundle 开关不卸载 fiber——rc.5 reload() 仅静态重组，但该事件经官方 remotes 转发、Web 客户端在重启前窗口存活，remote-events.ts:50 / setBundleEnabled→changed 发射）——对**仍等于插件应用值**的行发 unset（历史遗留默认值行一并清理；手工差异值保留）；守卫含 base 层门（防仅用户层路由的幻影覆盖行）；两路径全程 warn-only 不阻塞启动/卸载
- 已知边界（如实）：禁用时 Web 客户端未运行→该次交还错过（行保持至下次启用→保存→再禁用或手动清理）；保存 fan-out 遇版本冲突后直接禁用→旧值行滞留（同法清理）——均已写入 README
- 预防：接管类写入必须配套对称交还路径与守卫（只动自己写的值）；**桌面实效验证必须区分有无 HMR 的宿主行为**（本次复审抓出 dispose 通道在桌面为死路径的关键缺陷）；状态性假件测试（静态假件曾让 revert 静默漏测）


### 2026-11-19 版本对齐：桌面已升 0.2.2-rc.5，开发/审核基线同步

- 现象：桌面客户端静默升级至 0.2.2-rc.5（Info.plist 证实），而插件 devDeps 钉 rc.3、本地 harness 克隆无 rc.4/rc.5——审核源码与实机版本脱节风险
- 根因：桌面端自动更新未纳入开发流程的版本对齐检查（0.2.2-rc.2 时代曾因同因返工）
- 修复：①三 devDeps（primitives/ui-settings/settings）精确钉 0.2.2-rc.5，全套回归 73/73（pretest 以 rc.5 发布源码编译真模型=类型兼容实证）②harness fetch origin 获 dsh-v0.2.2-rc.3/4/5 tag；核实 rc.3→rc.5 的 settings-form 三文件与 tag 逐字一致、llm-pi-ai/attachment 图片管线零变更——插件零适配
- 预防：后续源码审核一律引用 `dsh-v0.2.2-rc.5`（或更新 tag），不再用 f3803c9697；桌面每次升级后核对 devDeps/tag 对齐
- 附带澄清（同日审核）：profile `cordis.patch.yml` 中 `providers.路由键.requestImagePixelBudget` 为官方字段名（路由键=各 pi-ai 路由 id）、插件设置卡保存 fan-out 写入（值=官方默认，存在性覆盖语义；"恢复默认"→保存即 fan-out unset 消行）；插件自身在该文件零持久化（无 mm-resilience 段）


### 2026-11-19 描述呈现重构：气泡回归原生，描述走官方上下文注入行（用户定夺 A 方案）

- 现象：实测发现解析结果+模型信息以长标签渲染进用户气泡，且插在图片与用户提问之间，视觉上"替换"了用户输入（日志取证：用户文字实际在档，为渲染顺序+标签冗长所致）
- 定夺原则：插件只改后端执行方式；前端交互与原生 DSH 一致；插件信息仅错误场景呈现
- 实现：用户消息仅打 offloaded 标记（气泡逐像素原生）；描述改由**独立持久消息**承载——source `{kind:'mm-image-archive', form:'notice'}`，命中 DSH 官方上下文注入渲染（`source.kind≠'user'` → ContextInjectionRow 折叠行，event-projection.ts 对自定义 kind 一等支持）；描述失败/纯文本路由→不产生任何行；解析/回看/复用/出清机制不变
- 证据链：ui-chat conversation-nodes/message.ts:100（kind≠user→context）、event-projection.ts:56-72（自定义 kind→inject 行+label）、KNOWN_FORMS 含 notice
- 锁定：blocks/entry/integration 测试改写为上下文行语义（83/83）；patterns.md P1 沉淀配方与禁忌
- 测试：blocks/entry/integration 全部改写为上下文行语义（73/73）


### 2026-11-18 插件页详情文档与 README 分离（用户定夺）

- 现象：插件页红框长文=包内 README.md 回退渲染，开发者向内容（安装命令/测试说明）直达终端用户
- 锁定：契约测试锁定 meta.detail 路径合法性与文件存在性；patterns.md P2 沉淀配方
- 实现：新增用户向双语详情文档 docs/plugin-page.zh.md / .en.md（定位一句话+三设置项+行为要点）；locale meta 增 `detail` 键按语言链指向（官方规则：包根相对 .md、命名文件不存在=硬错不回退，契约测试锁定文件存在性与路径合法性）；README 顶部注明分工


### 2026-11-18 移除「已覆盖」徽章；保存后提示「已保存」（用户定夺）

- 现象：编辑阶段即出现的「已覆盖」徽章本身构成误导（用户定夺：不需要）
- 实现：官方徽章强制关闭（overridden 恒 false）；「恢复默认」改为自有官方样式小按钮（.reset 同值），仅当**当前值≠官方默认**时显示（编辑中草稿或已保存值皆然，改回默认立即消失，点击暂存官方 clear 语义不变）；保存成功后状态行提示**「已保存」**（像素字段为路由应用/清除消息，同样隐含保存成功）
- 官方徽章与恢复默认按钮同块绑定不可拆分（fields.tsx:79-93），故按钮自绘但样式逐值取官方 .reset
- 回归：V1.G（值≠默认才显示/改回即隐/存在性=默认不显示）+ V1.H（非像素字段保存落库+已保存状态行）（74/74）


### 2026-11-18 设置卡布局锁两列（用户定向补充）

- 现象：单区域合并后官方自适应网格在宽窗口下列成三列一行，用户要的是合并前排布（上行两字段+并行数独占一行，仅去掉标题间距）
- 修复：网格锁死两列 `repeat(2,minmax(min(220px,100%),1fr))`，第三字段 `grid-column:1/-1` 整行——任意窗口宽度稳定 2+1；结构断言入套件（73/73）

### 2026-11-18 已覆盖/恢复默认语义重定义 + 单区域合并（用户定夺）

- 现象 1：改值后出现「已覆盖 恢复默认」，改回默认值时**不消失**（误导）；且未保存阶段即出现
- 定夺与实现：「已覆盖/恢复默认」显示规则改为**有效值≠官方默认**（有效值=合法草稿，否则已提交值）——改回默认立即隐藏；已保存但等于默认的覆盖同样不显示。**有意偏离官方"用户层存在性"语义**（官方：覆盖即使等于默认仍显示），记录于 design-decisions
- 现象 2：「图片上限/图片解析」双区块标题对仅 3 个字段过于形式化、上下间距稀疏
- 定夺与实现：合并为**单一设置区域**（无区块标题，官方 auto-fit 网格三字段一体）；说明改为**每字段标签内联 ⓘ 悬停**（官方 label 行原样渲染节点 + 官方 Tooltip；3 条字段级提示取代原区块提示）
- 回归锁定：V1.G（改回默认即时隐藏徽章/草稿=已提交不脏/存在性=默认不显示）与单区域结构断言（73/73）


### 2026-11-18 移除「重新应用到全部路由」控件（用户定夺）

- 现象：该小字控件任何时刻可点，视觉上仍像一个功能按钮，与官方保存语义（有改动才可点）形成混淆
- 定夺：删除。其场景（模型页改路由后统一预算）由「改像素值→保存」天然覆盖；披露移入区块 ⓘ 悬停与 hint
- 保存按钮"有变更才转可用"为官方 SettingsForm 预期行为（脏且合法才可点），予以确认


### 2026-11-18 设置卡 UI 修复第二轮（v4：保存遥测 + ⓘ 统一 + 分隔线根除）

**修复 1：保存按钮无效 / 「重新应用」被当作保存（四要素）**

- 现象：桌面实测点「保存」无效果（按钮永久置灰）；底部「重新应用到全部路由」成为事实上的可用操作；「恢复默认」从未出现
- 根因（两轮定位）：第一轮复现台（c2cfd6b）证明官方 SettingsFormModel+我方接线全链路正确，故障在组件生命周期层；第二轮对照官方「网页搜索与获取」卡（web-search/src/client/index.ts:51-56，控制器在 apply() 创建、随插件销毁）定谳——我方 `useState` 内建模型 + `useEffect` 卸载时 `model.dispose()`：React StrictMode 挂载→模拟卸载→重挂载回放中模型被 dispose 后不再重建（useState 初始化器不重跑）→ store 监听清空 → 编辑仍暂存但永不重渲染 → 保存按钮永久 dirty=false 置灰；DSH 客户端组件明确按 StrictMode 重挂载语义设计（resources.ts:8、ui-chat 组件测试均包 StrictMode）。自绘「重新应用」独立 onClick 不依赖 store，故仍可点——症状完全吻合
- 修复：控制器提升至 apply()（官方 web-search 同构）：SettingsFormModel 创建一次、bind 一次、`ctx.effect` 随插件生命周期销毁；组件仅消费（useSyncExternalStore），无组件级 dispose；V1.F 重挂载回归测试锁定（72/72）
- 预防：组件不得持有跨渲染可销毁资源的生命周期处置权——凡"创建一次、页面反复挂载"的状态一律提升到 apply 作用域（对齐官方 companion-card 模式）；真模型+重挂载仿真入常驻套件

**修复 2：「恢复默认」缺失（四要素）**

- 现象：字段旁从未出现「已覆盖/恢复默认」
- 根因：官方语义=仅当用户层存在该字段覆盖时渲染；保存从未落库（见修复 1）→ 覆盖永不产生 → 按钮永不出现。复现台 V1.B/V1.C 证明一旦保存落库，覆盖与恢复默认即按官方语义出现并工作（unset 路由覆盖同步）
- 修复：随修复 1 解决；README 验收清单明示该官方语义
- 预防：同修复 1 遥测

**修复 3：字段 ⓘ 交互与悬停排版（用户定夺：删字段 ⓘ，悬停集中区块级）**

- 现象：字段标签后 ⓘ（官方点按展开式）悬停无反应；展开后多段长文撑乱行高、左右列失衡
- 根因：官方 SettingsValueField 的 help 为点按展开控件，与用户期望的悬停不符；长披露体量不适合内联展开
- 修复：字段 help 全删（无 ⓘ 无展开区），每字段保留单行 hint；区块标题 ⓘ（Tooltip 悬停）文案重写为字段组语义（≤3 短句）；长披露压缩进 hint/保存状态行/README
- 预防：交互模式与官方组件能力对齐后再引入

**修复 4：孤立半宽分隔线（四要素）**

- 现象：右半栏出现无来源的水平细线
- 根因：官方 `fields.module.css` 的 `.field + .field { border-top }` 假设字段纵向堆叠；双列网格中右列字段作为相邻兄弟继承半宽顶边线
- 修复：每字段包 `div.mmrr-cell`（镜像官方 `.limit` 包装），兄弟关系断开，规则不再命中（零 !important）
- 预防：引入官方组件入非官方容器结构时，核对官方样式规则的兄弟选择器假设

**增强：间距节奏统一**——底部「重新应用+状态行」同行（官方 .reset 同款弱化样式，flex gap12）；保存未改动置灰/改动点亮为官方行为（README 澄清）

### 2026-11-18 设置卡官方对齐重构（v2.1）

**变更**

- 卡片重写为官方「子智能体」插件页卡同构：无边框扁平布局、区块标题（图片上限/图片解析）+ ⓘ 官方 Tooltip 悬停说明、官方 `SettingsForm`/`SettingsValueField`/`SettingsFormModel` 组件（已覆盖徽章/恢复默认/官方保存条），移除全部手绘控件样式
- 字段默认值改为**官方接管值**：像素上限 2048×2048=4,194,304（=llm-pi-ai 默认）；每条消息解析上限 20（=attachment-local 默认）——安装即与官方行为数值一致
- 「恢复默认」升级为官方原生语义（清除用户层覆盖→重继承默认），且像素字段恢复默认时同步 **unset** 全部 pi-ai 路由的像素预算覆盖（此前仅 set，恢复不彻底——E1 独立审核发现的真窟窿）
- **移除**：卡片内启用开关（总开关=插件页官方启停开关，关闭即官方自动接管）、解析路由 Provider/Model（路由永远随会话所选模型；非多模态模型→解析不可用即正确行为）、单次超时/总额预算字段（固化代码常量 10s/15s，护栏不变）、预设胶囊按钮（预设值移入字段 ⓘ 帮助）
- 客户端数值字段增加范围校验（官方 limitField 模式）：越界草稿行内标红并阻止保存，而非保存时被宿主拒绝
- describe：新增并发数之外的超时/预算测试缝参数（`timeoutMs`/`totalBudgetMs`）

**修复（独立审核 E1 发现，8 项全采纳）**

- 图标导出名修正：`IconInfoOutlineRegular`（`IconInfo` 不存在）
- 恢复默认的 fan-out 语义补全（见上）
- 其余 6 项为文档/测试面收尾（见 docs/design-decisions.md 附录）

**修复（独立复审 E6 发现，4 项全采纳）**

- 「重新应用到全部路由」改用**已提交值**（此前误取未保存草稿，可能把无效值写向全部路由）
- ⓘ 帮助正文本地化（此前硬编码中文；现为 zh/en 字典 
 分行字符串，逐行渲染为 `p` 元素，官方 help 样式）
- 路由写入的传输失败与版本冲突分文案（此前网络错误被误报为"版本冲突"）
- 移除 slots.inject 被忽略的第三参数；locale meta 一行小字刷新为当前字段语义

### 2026-11-17 从零重建（v2）

以 0.2.2-rc.3 实机源码三方互证（rc.3 asar + 0.2.2-alpha.2 源码 + dsh-subagent-plus 0.0.4 实物）重写全部实现：混合式归档（offloaded 标记+描述标签，首请求起零图片字节）、有界 describe 通道、pruner 模式像素出清、mm_view_image 条件门控回看、插件页设置卡、契约保真集成测试。此前补救式实现（80+ 提交）归档于 `dsh-mm-resilience-archive-20261117.tar.zst`。
