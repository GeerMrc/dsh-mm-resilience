# TB 执行日志（2026-12-19 接管整改批）

各任务（D1–D8）执行记录按节追加。验收判据以各任务书为准。

## D1

- 状态：已完成（待独立审核）
- 提交：`fix(tools): migrate when-gated registration to 0.3 AgentToolRegistry with 0.2 fallback`

### 改动文件清单

- `src/tool.js`：新增 `AgentScopedToolRegistry`（镜像 dsh-v0.3.0-rc.1 `packages/core/tools/src/agent-tools.ts` `AgentToolRegistry` 语义）与双形态注册适配器 `registerViewImageTool(ctx, { llm, describer })`；`imageCapable` 提升为模块级（execute 路由门 / 0.2 when 条件 / 0.3 逐 Agent 检查共用）；`whenHandler` 保留为 0.2 线 register 条件；execute 内严格路由门（原 :81-89）逐字保留为第二道闸。
- `src/index.js`：:52-53 双参调用改接 `registerViewImageTool`；`inject` 增补 `'agents'`（两线均有该服务：dsh-v0.2.2-rc.5:260 / dsh-v0.3.0-rc.1:304 `packages/core/agent/src/index.ts`，不破坏 0.2 激活）。
- `tests/tool.test.js`：when 组改名锚定 0.2 语义；新增注册适配器用例组（0.2 回退、0.3 include-不-双参、多模态正面、两条非多模态负面、unscoped 视图、agent/created、model/selection 重查、同路由去重、preset 必重查、新查作废旧答、卸载后丢弃答案、set 拒绝未注册名）。
- `tests/entry.test.js`：首用例改名 0.2 接线语义（断言不变）；新增 0.3 形态接线用例（include 路径、无双参 register、pre-step 监听器照常、capable Agent 在被 include 的 registry 中可见）。

### 挂点实现说明（与 upgrade-guide 正本及源码实读的对照）

- 迁移依据：`git show dsh-v0.3.0-rc.4:docs/upgrade-guide/v0.2.3-alpha.2/tool-registry-roots/guide.zh.md` 迁移步 3；参考实现 dsh-v0.3.0-rc.1 `packages/web/tool-web/src/readiness.ts`（`addWhenRouteReady`）。四挂点与 breakage.md 必核项 1 记录一致，无冲突：
  1. `agent/created`：`await check(agent)`（创建期等待首个答案，tool-web 同构）。
  2. 条件输入事件：`session/event` 过滤 `model/selection` / `request/header`，`ctx.agents.get(session.id)` 定位 Agent 后重查；同 provider+model 对去重跳过（tool-web 按 provider 去重，本插件能力判定粒度为 provider+model 对，去重键随之）。
  3. `agent-preset/selected`：命中即无条件重查（镜像 tool-web 对 preset 事件的保守选择）。
  4. 加载时：对 `ctx.agents.list()` 逐 Agent 后台检查。
- 并发语义：per-Agent 最新检查标记（WeakMap 身份比较）——新检查作废旧答案；步骤进行中沿用上一答案；`closed` 旗（checks effect 的 disposer）丢弃卸载后才落定的答案。
- registry 形态裁定：**不 import `@deepseek-ai/dsh-tools`**——0.2 线该包无 `AgentToolRegistry` 导出（`git ls-tree dsh-v0.2.2-rc.5 packages/core/tools/src/` 无 agent-tools.ts），静态命名导入在 0.2 线是 ESM link 错误；动态导入则依赖声明面（归 D3）先拓宽。故按 include 契约（dsh-v0.3.0-rc.1 `packages/core/tools/src/index.ts` `ToolLayer.candidates/names` 只读 `get(name, scope)` / `getAll(scope)`）自建等价 registry，语义逐行镜像 agent-tools.ts（含 `set` 对未注册名的 throw 与 unscoped 全量视图），锚注释已落位。
- 0.2 兼容：feature-detect `typeof ctx.tools.include !== 'function'` → 回退原双参 `register(toolDefinition, { when: whenHandler })`（锚 dsh-v0.2.2-rc.5 `packages/core/tools/src/index.ts` `register(definition, options)` 的 step-time `when` 语义）；0.2 线不抛错、行为与迁移前逐字等价。

### 测试计数前后对比

- 前：83/83（ta2-test-baseline.md 干净 clone 复现基线）。
- 后：**97/97**（`# tests 97 / # pass 97 / # fail 0`，node v22.23.2 + 内嵌 pnpm 自切 v10.11.0，pretest tsc 通过）。净增 14：tool.test.js +13、entry.test.js +1，无删例。
- 非多模态路由负面用例名：`0.3 gating negative: a non-multimodal modelSelection keeps the tool out of the registry`（辅助负面：`0.3 gating negative: an Agent without a resolvable route stays hidden`）；多模态正面：`0.3 gating positive: an image-capable Agent sees mm_view_image in the registry`。

### grep 证据

`grep -rn "register(" src/ | grep -v "//"` 代码命中仅三处：`src/tool.js:96 register(tool)`（自建 registry 单参方法）、`src/tool.js:306 ctx.tools.register(toolDefinition, { when: whenHandler })`（**唯一双参残留，位于 feature-detect 回退分支内，:304-305 有 0.2.2-rc.5 源码锚注释**）、`src/tool.js:311 registry.register(toolDefinition)`（单参）。`grep -rn "register(.*,.*{" src/` 双参模式仅再命中两行注释（:9 / :260）。`src/index.js` 零 register 调用。

### 遗留与移交

- 技术债：无新增（自建 registry 的裁定依据已锚注释；若 D3 后续声明面拓宽引入 `@deepseek-ai/dsh-tools` peer，可评估改回官方类导入，行为等价）。
- 沙箱双 profile 冒烟按任务书属 D9 批量执行。
