# T-A2：clone 规程测试基线报告

- 日期：2026-12-19
- 任务 ID：T-A2
- 对象仓：`/Volumes/IPFSJK/Zcode/dsh-mm-resilience`（HEAD `bdd15bd`，v0.0.3）
- 结论一句话：clone 全新目录 + frozen-lockfile install + `pnpm test` 一次性全绿，83/83 通过，基线可复现，无红项归因。

## 1. 环境交叉预检（三值）

| 项 | 值 | 说明 |
| --- | --- | --- |
| shell node | `v20.18.3` | `/Users/aibot/.nvm/versions/node/v20.18.3/bin/node`（nvm 默认）。另可用：nvm v22.23.2、nvm v24.24.0、homebrew v24.3.0 |
| pnpm@10.11.0 engines.node | `">=18.12"` | `npm view pnpm@10.11.0 engines.node --json --registry https://registry.npmjs.org` |
| shell pnpm | 不可用 | `command -v pnpm` 指向 nvm bin，实际解析到 `~/Library/pnpm/.tools/pnpm/11.28.5`，在 Node v20.18.3 下崩溃：`ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite`（pnpm 11 需 Node ≥22.13） |

判定与选型：

- Node v20.18.3 满足 pnpm@10.11.0 的 engines（`>=18.12`），但**不满足仓自身 `engines.node: ">=22.19"`**。
- 按任务约定改用宿主内嵌 pnpm：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/pnpm/bin/pnpm.cjs`，以 `node` 直接调 .cjs 绝对路径。
- 解释器选用 **nvm v22.23.2**（同时满足内嵌 pnpm ≥22.13 与仓 engines ≥22.19；未走 `runtime/bin/node` shim），并将该 node bin 目录前置到 PATH，使 install/test 生命周期脚本同源。
- 内嵌 pnpm `--version`（项目外运行）= **11.28.5**；进入本项目执行 install 时输出 `using pnpm v10.11.0` —— 内嵌 pnpm 11 按仓 `packageManager: pnpm@10.11.0` 字段自切换版本，实际执行 install/test 的即 pnpm 10.11.0，与仓声明一致。

## 2. 源仓远端面记录

```
$ git -C /Volumes/IPFSJK/Zcode/dsh-mm-resilience remote -v
origin  https://github.com/GeerMrc/dsh-mm-resilience.git (fetch)
origin  https://github.com/GeerMrc/dsh-mm-resilience.git (push)
```

clone 系自**本地路径** `git clone /Volumes/IPFSJK/Zcode/dsh-mm-resilience <tmp>/dsh-mm-resilience`，故 clone 内 `origin` 指向本地路径，属**本地伪造面**；源仓声明的真实远端为上记 GitHub 面。clone HEAD = `bdd15bd`，与源仓一致。lockfileVersion `9.0`。

## 3. install / test 结果

clone 目录：`mktemp -d` 生成 `/var/folders/.../T/ta2-clone-XDru7V/dsh-mm-resilience`（全新空目录，非源仓就地操作）。

### pnpm install --frozen-lockfile — 通过

- 命令：`node <embedded pnpm.cjs> install --frozen-lockfile`（解释器 nvm v22.23.2）
- `Lockfile is up to date, resolution step is skipped`；`Packages: +32`
- 关键落点：`@deepseek-ai/cordis 4.1.0`、`@deepseek-ai/dsh-llm 0.2.0-rc.2`、`@deepseek-ai/schemastery 3.19.0`；devDeps：`dsh-client-store 0.1.2-alpha.2`、`dsh-client-ui-primitives 0.2.2-rc.5`、`dsh-client-ui-settings 0.2.2-rc.5`、`typescript 7.0.2`
- 耗时：`Done in 4.5s using pnpm v10.11.0`（wall 约 7.3s）

### pnpm test — 通过（83/83）

- 命令：`node <embedded pnpm.cjs> test`（同一 PATH 前置 node v22.23.2）
- pretest（tsc）先行成功，产物 `.compiled/form-model.js` 生成（`.compiled/` 在 .gitignore 第 4 行）
- 汇总行（node:test 原始输出）：

```
1..83
# tests 83
# suites 0
# pass 83
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 202.19425
```

- 耗时：测试器内部 202ms；整条 `pnpm test`（含 pretest tsc，TypeScript 7.0.2 原生版）wall 约 0.8s
- 尾部样例：`ok 82 - render: one settled result …`、`ok 83 - render: empty description renders the honest unavailable line`

## 4. 归因结论（三分）

测试为绿，红项归因三分不适用：

- ① 环境类（基线不可复现）：**无** —— 干净 clone 一次通过。
- ② 结构性接线类（需先 build）：**无** —— 仓无 build 脚本；pretest 即完成唯一前置编译（tsc 编 node_modules 内 primitives 源到 `.compiled/`），`pnpm test` 一条命令自洽。
- ③ 缺陷：**无**。

与仓历史自述比对：自述 83/83（0.2.2-rc.5 devDeps 线）与本次实测一致，**基线可复现**。

## 5. pretest 路径存在性证据（特别记录）

- pretest 目标：`node_modules/@deepseek-ai/dsh-client-ui-primitives/src/settings-form/form-model.ts`
- 安装后实测：**存在**，`-rw-r--r-- 14852 bytes`（`dsh-client-ui-primitives@0.2.2-rc.5` 发布 tarball 随包携带 `src/`，包内同时有 `lib/` 与 `src/`）
- 因此 pretest 不因路径缺失而红，「测试链耦合依赖内部布局」的证据**不成立**：耦合确实存在（test 编译 node_modules 内部 src 布局，且依赖发布方持续在 tarball 里附 src），但当前 0.2.2-rc.5 线上该布局真实存在，链条闭合。
- 附注：`node_modules/.bin/tsc` 存在，`tsc --version` = `Version 7.0.2`。

## 6. 清理确认

- `rm -rf /var/folders/.../T/ta2-clone-XDru7V` 后 `ls` 返回 `No such file or directory` —— clone 副本已删除。
- 源仓本次未改动任何版本库内容（仅新增本报告于 `docs/takeover/2026-12-19/`，属审核产出文件）。

## 7. 附带观察（非任务项，供 T-A4 参考）

- 仓树内提交了两个历史 tarball 产物：`dsh-mm-resilience-0.0.1.tgz`、`dsh-mm-resilience-0.0.2.tgz`（发布残留入库）。
- 仓 `packageManager: pnpm@10.11.0` 与宿主内嵌 pnpm 11.28.5 不一致，但 11 的 manage-package-manager-versions 自切换使实际执行者为 10.11.0，无行为偏差。
