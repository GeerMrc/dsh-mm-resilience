# ① 任务书 D8 — 文档修正包

- 任务名 / 仓 / 日期：README/CHANGELOG 事实句修正 / dsh-mm-resilience / 2026-12-19
- 目标：① README.md 版本纪律段（:77「v0.0.1，全本地，零远端；升版与发布须经人工定夺」）更新为现行状态（0.0.3→将发 0.0.4、GitHub 远端、npm latest、OIDC tag 触发自动发布、升版走 versioning 四方一致纪律）；② README.md:73 阶段指针更新或改历史归档列表；③ CHANGELOG.md:5 头部同簇过期句同步；④ CHANGELOG「## 0.0.1（未发布）」标题修正（0.0.1 实已发布——npm versions 实锚）；⑤ README 配置速览 yaml 块键与 Config 真实键对账（maxImagePixels/maxDescribedPerMessage/describeConcurrency——失真则改，无失真则记录核销）。功能声明句失真 0 项（③ 已对账）不动。
- 验收：修正后逐句有事实锚（CHANGELOG/tag/npm/工作流文件）；文档对账复核零失真；`pnpm test` 照绿（文档面不涉测试，确认无意外破坏）。
- 裁定引用：ruling-record 裁定 8（待追认默认值）/ CG-14/15/F4；dev-plan D8。
- 证据落位：tb-exec-log.md D8 节 + diff。
