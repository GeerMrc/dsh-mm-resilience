# T-A4 前置机械证据（编排会话 2026-12-19 收集，供审计 Agent 汇总引用）

## 密钥全历史扫描
- `node <技能根>/templates/scripts/scan-secrets.mjs --root <仓>` → **no secret-looking content in history (171 blobs scanned)**，exit 0。零命中。

## tag ↔ npm 差集
- git tags: `v0.0.1, v0.0.2, v0.0.3`
- npm versions: `0.0.0-stage, 0.0.1, 0.0.2, 0.0.3`
- diff：npm 侧多 `0.0.0-stage` 一条（占位首发通道设计内产物——scaffold §5 占位首发无 tag 形态；仓 docs/release-runbook.md 有对应记录）。**无 tag 指向未发布提交的异常项**。判定：已核实记录，不构成缺口。

## 大文件
- `git rev-list --objects --all | git cat-file --batch-check` >5MB 过滤：**零命中**。

## git 仓健康面
- 默认分支 `main` ✓；远端 origin = github.com/GeerMrc/dsh-mm-resilience.git（与 package.json repository 一致）
- LICENSE（MIT, GeerMrc）/ pnpm-lock.yaml / .gitignore 在档 ✓
- `git ls-files node_modules lib dist-artifacts` 空 ✓；**`git ls-files '*.tgz'` 命中 2 件**：`dsh-mm-resilience-0.0.1.tgz`、`dsh-mm-resilience-0.0.2.tgz`（初筛 P2 git「build artifacts tracked」实锚——处置待裁定：出库）
- 工作树干净度：盘点期证据（index mtime = 最后提交秒，无晚于提交的文件改动）+ 本轮 `git status --short` 待 T-A4 复证

## patch 双契约 + 三腿（审计态三断言，全部只读）
- ① insert 信封存在：`grep -nE "^\s*- insert:" cordis.patch.yml` → `4:- insert:` ✓
- ② disabled 行仅限 ui-settings-*：awk 输出**空列表**（全仓无 disabled 行）✓
- ③ 三腿一致：技能 node 单行断言 → `patch insert name: dsh-mm-resilience vs package.json name: dsh-mm-resilience`，exit 0 ✓；第三腿 client bundle 注册 id：`client/index.js` 的 `window.__ModuleLoader__.load({ id: 'dsh-mm-resilience', … })` == 包名 ✓（盘点报告锚）
- 钉序：patch 仅一行 insert，无同 id 行组，钉序风险不存在。

## npm owner（versioning §1a 前置步）
- `npm owner ls dsh-mm-resilience --registry https://registry.npmjs.org` → `maricgeer <maricgeer@gmail.com>`（唯一 maintainer）。本机 npm 账号即 maricgeer（用户级指令 npm 发布纪律锚定的账号）——**身份核验通过**，版本线归属本方，允许对齐/续发操作。
