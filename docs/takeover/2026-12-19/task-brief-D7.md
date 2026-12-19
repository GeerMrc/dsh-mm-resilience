# ① 任务书 D7 — CI / preflight / tgz 出库

- 任务名 / 仓 / 日期：发布与回归机械门补装 / dsh-mm-resilience / 2026-12-19
- 目标：① `.github/workflows/ci.yml` 新增（on push/PR main；install --frozen-lockfile → typecheck → test；node 22 + pnpm/action-setup@v4 按 packageManager）；② `scripts/release-preflight.mjs` 从模板复制（`/Users/aibot/.zcode/skills/dsh-plugin-dev/templates/scripts/release-preflight.mjs`）并在 release.yml 的 npm pack 之后、publish 之前接 `node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` 步；③ 两 tarball `git rm --cached` + `.gitignore` 加 `*.tgz`。既有 workflow 审计：release.yml 凭据 OIDC 合规（无 NPM_TOKEN 类）、触发器 tag-only 与 ci.yml push/PR 无重叠。
- 验收：① ci.yml 本地等效命令序绿（同 D5 typecheck + test）；② `npm pack --pack-destination dist-artifacts && node scripts/release-preflight.mjs --tarball dist-artifacts/*.tgz` exit 0；③ `git ls-files '*.tgz'` 输出为空；④ release.yml YAML 语法过（node 解析或 actionlint 若有）。
- 裁定引用：ruling-record 裁定 3/5/6（待追认默认值）/ CG-09/11；dev-plan D7。
- 证据落位：tb-exec-log.md D7 节 + preflight 输出。
