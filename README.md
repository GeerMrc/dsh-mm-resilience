# dsh-mm-resilience（开发者文档）

> 插件页显示的用户文档是 [docs/plugin-page.zh.md](docs/plugin-page.zh.md)（由 locale `meta.detail` 指定，英语言环境读 [en](docs/plugin-page.en.md)）；本 README 面向开发与验收。

DSH 桌面客户端（0.2.2-rc.5 已核验）第三方插件：**图片解析归档复用**——每张图片首次入会时解析一次并归档打标，此后所有请求零图片字节重发，从根源上消灭"多模态网关故障卡死会话"这一故障类（[故障报告](docs/fault-report-session-0e2f3132.md)）。

## 工作原理（纯预防，零补救）

```
贴图 ──pre-step──▶ 图片块标 offloaded:true（气泡与原生 DSH 完全一致）
                 + 机器描述走独立折叠解析行（官方上下文注入样式，含来源行）
                        │
所有后续请求 ◀── projectOffloadedImages：图片字节→官方占位文本
                        │
模型/用户明示回看 ──▶ mm_view_image 工具（下一个请求附原图恰好一次）
                        │
下一个 pre-step ──▶ 有日志的 surface replace 出清像素
```

- **解析一次**：贴图瞬间经**会话当前所选模型**（无独立路由——非多模态模型则解析不可用、归档不带描述，即官方正确行为）做一次单图描述调用（有界并发/单次超时/总额硬预算/attachmentId 缓存）；失败=仅归档不带描述，绝不阻塞发送。
- **终身复用**：持久化的 user/message 即档案；同图重贴同 attachmentId 直接命中缓存。
- **明示回看**：`mm_view_image(attachmentId)`（与原生 `read_image` 区别：本工具按会话内 attachmentId 查看贴图，read_image 读文件路径）；仅在视觉路由上暴露；像素随其后第一个请求传递恰好一次，再下一个请求前出清（重启后至多多搭一轮）。
- **总开关 = 插件页右上官方启停开关（对称接管/交还）**：安装/启用即接管——像素预算行自动补齐到缺失的 pi-ai 路由（含模型页新增的路由；不动已有显式值的路由）；**禁用/卸载即自动交还**——仍等于插件应用值的 `requestImagePixelBudget` 行被清除、各路由回归官方默认（你在模型页手工设的不同值原样保留）；重新开启自动重新接管且配置不丢。交还在禁用开关拨动后立即经 Web 客户端通道执行（桌面宿主无 HMR、插件本体要到重启才真正卸载——交并不依赖重启）；若禁用时 Web 客户端恰好未运行，交还会在该次错过，行保持至下次启用→设置卡保存→再禁用，或手动删除配置行。极窄残余：保存像素值时若路由写入遇版本冲突提示且随后直接禁用，旧值行可能滞留——再次启用→保存→禁用即可清理。

## 设置卡（插件页 → dsh-mm-resilience，官方「子智能体」卡同构）

官方扁平风格：**单一设置区域**（三字段一体、无区块标题），每字段标签内联 ⓘ 悬停说明 + 官方保存条。**默认值 = DSH 官方默认（安装即接管一致态）**；无「已覆盖」徽章——「恢复默认」小按钮仅在**当前值≠官方默认**时出现（改回默认立即消失），保存成功后状态行提示「已保存」。

| 设置 | 默认（=官方） | 说明 |
|---|---|---|
| 图片像素上限（宽×高总像素） | 2048×2048=4,194,304（官方 requestImagePixelBudget 默认） | 接管官方参数：保存时写入当前全部 pi-ai 路由；「恢复默认」同时**清除**各路由覆盖值回到官方默认 |
| 每条消息解析上限（张） | 20（官方 maxImagesPerMessage 默认） | 前 N 张获机器描述，其余仅归档（可回看）；下调省解析耗时/成本 |
| 多图解析并行数 | 4 | 一条消息贴多图时同时进行的解析调用数（1–8）；解析全部完成后主请求才发出，不与会话模型执行并行冲突 |

完整披露见各字段标签内联 ⓘ 悬停与字段 hint（上限 2048×2048 封顶、不覆盖 DeepSeek 原生路由、模型页改路由后改值→保存即可重新应用到全部路由）。

## 安装 / 卸载

```sh
# 安装（桌面 profile）
cd ~/.dsh/profiles/desktop
# package.json: dependencies 加 "dsh-mm-resilience": "link:/Volumes/IPFSJK/Zcode/dsh-mm-resilience"
#              dsh.profile.bundles 加 "dsh-mm-resilience"
pnpm install   # 完全退出并重启 DSH（ClientModuleRegistry 负缓存，热改不生效）
```

卸载=删除上述两处条目 + `pnpm install` + 重启。DSH 客户端本体（/Applications）零改动。

## 桌面验收清单（重启 DSH 后）

1. ☐ 卡片=无边框官方扁平风格：**单一区域**三个字段（无区块标题、间距紧凑）；每个字段标签后 ⓘ**悬停**出该字段说明；输入框下单行 hint
2. ☐ 全页**无孤立半宽分隔线**
3. ☐ 像素上限默认 4194304、解析上限默认 20、并行数默认 4（官方接管态）；未改动时「保存」置灰、改动后点亮（官方行为）
4. ☐ 修改任一字段→点「保存」：值落库；若保存未生效，提示行会显示诊断信息（status/writable/revision）——请连同 DevTools 控制台 `[mm-resilience]` 两行日志一并截图反馈
5. ☐ 全程无「已覆盖」徽章；值≠官方默认时字段下方出现「恢复默认」小按钮（改回默认立即消失）；点「保存」→状态行「已保存」（像素字段显示路由应用/清除消息）；「恢复默认」→保存→回官方默认（像素字段同步清除路由覆盖）
6. ☐ 底部无任何附加操作按钮；保存后的路由应用/诊断提示以一行浅色状态文字出现
7. ☐ 对称接管/交还：设置自定义像素值→保存→禁用插件→查 `~/.dsh/profiles/desktop/cordis.patch.yml` 该路由 `requestImagePixelBudget` 行**已消失**（交还官方默认）；重新启用→行**自动补回**为你的值；模型页手工设的不同值全程不受影响
8. ☐ 贴一张截图：**你的气泡与原生一致（文字+缩略图，零插件文本）**；其下出现一条默认折叠的解析记录行（点开见机器描述+来源）；网络面板确认第一个模型请求无图片 base64；解析上限改 1 连贴 2 图→解析行只含第一张（第二张无行文，仍可回看）

## 开发

```sh
pnpm install
pnpm test        # node --test（契约门/单测/契约保真集成/客户端冒烟/真实官方模型复现台+覆盖规则回归+交还专项）
```

- `src/` 宿主半：config / blocks（混合式重写）/ describe（有界描述通道）/ egress（pruner 模式出清）/ tool / index（pre-step 接线）
- `client/index.js` 预构建工厂文件（经典 script；卡片全部复用官方 ui-primitives 组件）
- `docs/design-decisions.md` 全部设计裁定与证据

## 阶段归档

- 当前阶段（2026-12-19 接管适配批，目标 v0.0.4）：[docs/takeover/2026-12-19/](docs/takeover/2026-12-19/)（整改任务书与执行记录 [tb-exec-log.md](docs/takeover/2026-12-19/tb-exec-log.md)）
- 2026-11-23 npm 就绪与首个 OIDC 自动发布（0.0.2/0.0.3）：[CHANGELOG](CHANGELOG.md) 对应条目
- 2026-11-18 设置卡官方对齐与 UI/UX 打磨：[docs/phase-2026-11-18-ui-archive.md](docs/phase-2026-11-18-ui-archive.md)（含实测验证清单 A/B 与待讨论疑问 Q1–Q5）

## 版本纪律

版本线 v0.0.3（v0.0.4 接管适配批进行中）；远端 [github.com/GeerMrc/dsh-mm-resilience](https://github.com/GeerMrc/dsh-mm-resilience)，npm latest 0.0.3。发布走 tag 触发的 OIDC 自动发布：推 `v*` tag → [release.yml](.github/workflows/release.yml)（test → pack → preflight 白名单门 → GitHub Release → npm publish），v0.0.3 起全链路无手动介入。升版纪律 = 四方一致（本地仓 `package.json` = GitHub 远端 = tag = npm）+ preflight 门不过不发（跨切纪律见 [patterns.md](docs/patterns.md) P6）。变更见 [CHANGELOG](CHANGELOG.md)。
