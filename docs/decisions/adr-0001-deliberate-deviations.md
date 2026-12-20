# ADR-0001: Deliberate deviations recorded for the governance pass

- **Status**: accepted
- **Date**: 2026-12-21
- **Type**: arch

## Context

The dsh-plugin-dev mechanical diagnose (legacy-audit first pass) and the takeover engineering review surface findings by pattern, not by intent. Three shapes in this repository are deliberate design decisions that a naive pattern scan would grade as defects. This ADR records each with its code anchor, the scanner row it answers, and the guard that keeps it safe, so an auditor can mark the rows "intentional deviation, ADR on file" (legacy-audit §5 remediation-closeout triage: 已修 | 有意偏离（ADR 在档） | 用户裁定挂账).

## Deviation 1 — Two-argument `ctx.tools.register` fallback adapter

**Anchor**: `src/tool.js:396-401` (the 0.2-line call at `src/tool.js:399`), inside `registerViewImageTool`.

```js
if (typeof ctx.tools?.include !== 'function') {
  // 0.2 line: dual-parameter register whose `when` condition gates per
  // step (dsh-v0.2.2-rc.5 packages/core/tools/src/index.ts, register()).
  ctx.tools.register(toolDefinition, { when: whenHandler })
  return undefined
}
```

**What it is**: a dual-line adapter. DSH 0.3 mounts the tool through a per-Agent `AgentScopedToolRegistry` via `ctx.tools.include()`, adding/removing it at the four hook points the official migration prescribes (`agent/created` awaited; `session/event` for `model/selection` / `request/header` / `agent-preset/selected`; at load for every `ctx.agents.list()` Agent — upgrade-guide v0.2.3-alpha.2 "tool-registry-roots" step 3, reference implementation dsh-v0.3.0-rc.1 `packages/web/tool-web/src/readiness.ts`). DSH 0.2 (`dsh-v0.2.2-rc.5` `packages/core/tools/src/index.ts`) keeps `ctx.tools.register(definition, options)` with step-time `when` activation, so the 0.2 branch falls back to the unchanged dual-parameter call. The repo supports both lines by declaration (`engines.dsh` / peer `>=0.2.0-rc.1 <0.4.0`), so the 0.2 call site is reachable by design, not dead code.

**Why deliberate**: dropping the 0.2 fallback would break the declared 0.2.2 compatibility window (CHANGELOG 0.0.4: 下界保留，双线兼容承诺不变).

**What a scanner sees**: the diagnose migration group P1 "removed or renamed host APIs still referenced" — its `two-argument ctx.tools.register(x, { … })` pattern matches this line, with the note that on 0.3 hosts the options object is silently ignored (gating lost while activation continues). That is the exact failure the adapter prevents: the two-arg call executes only on hosts where `ctx.tools.include` does not exist, i.e. only where the second argument is still honored.

**Guard**: feature detection (`typeof ctx.tools?.include !== 'function'`) makes the branches mutually exclusive per host; execute-time gating still applies on both lines — `mm_view_image` re-resolves the route in `execute` and refuses on text-only routes (the strict gate at `src/tool.js:270-283`, `read_image`'s `assertImageCapableRoute` shape). Locked by negative cases in `tests/tool.test.js` (0.3 gating negatives: non-multimodal modelSelection keeps the tool out; Agent without a resolvable route stays hidden; execute refuses without a resolvable route / on text-only routes).

## Deviation 2 — pretest compiles the official form-model internals

**Anchor**: `package.json` `scripts.pretest`:

```
tsc --ignoreConfig node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/form-model.ts tests/stubs/dsh-client-store.d.ts --outDir .compiled --module es2022 --target es2022 --moduleResolution bundler --skipLibCheck
```

**What it is**: the pretest hook compiles the real official `SettingsFormModel` source shipped inside `@deepseek-ai/dsh-client-ui-primitives` (plus a local store stub declaration) into `.compiled/`, so `tests/repro-form-model.test.js` exercises the REAL official form-model behavior — not a hand-stub. The suite then asserts this plugin's settings card contract (save gating, restore-default appearance, official flat style) against the genuine official component.

**Why deliberate**: a hand-stubbed form-model would silently diverge from official behavior — the very risk the settings-card alignment phase (2026-11-18) existed to eliminate. Compiling the actual dependency source keeps the contract test pinned to what the host really renders.

**What a scanner sees**: the diagnose engineering group P2 "pretest compiles a dependency's internal sources" — the test then depends on `node_modules/**/src` surviving an upstream change; the suggested fixes are "vendor the file or drop the step".

**Guard**: the dependency is pinned exactly (`@deepseek-ai/dsh-client-ui-primitives` `0.3.0-rc.1` in devDependencies, lockfile committed); the 0.0.4 takeover already migrated this path once when upstream moved `src/` → `src/client/settings-form/` (CHANGELOG 0.0.4, pretest 路径随 ui-primitives 布局迁移), proving the coupling is visible and cheaply fixable when upstream moves; the `.compiled/` output is gitignored (`.gitignore` line 4: `.compiled/`) so nothing leaks into the tree or the tarball (not in the `files` whitelist).

## Deviation 3 — Ship-as-written pure JS (no build script)

**Anchor**: `package.json` — no `build` / `build:client` scripts; `exports["."]` → `./src/index.js`; `exports["./client"]` → `./client/index.js` (both committed tree files).

**What it is**: a pure-JS repository. The host half is loaded by the DSH host directly as ESM source; the client half is a committed prebuilt factory file (`client/index.js`, classic script reusing official ui-primitives components). There is no TypeScript build chain and no build artifact to produce; the engineering checks that exist are `pnpm run typecheck` (checkJs story, `tsc --noEmit` strict green) and `pnpm test` (104 cases including the client smoke suite).

**Why deliberate**: the legacy-audit pure-JS runbook (§工程面三项 / noScriptsAtAll 补齐) names exactly this form: stay JS with a checkJs story rather than manufacturing a build chain the runtime does not need.

**What a scanner sees**: two rows. (a) The engineering review row "client half ships as written (nothing builds it)" — the committed `exports["./client"]` → `./client/index.js` needs no build, so the row stays review-level (not a defect): with test/pretest present the diagnose grades it review, per the same criterion the runbook cites. (b) The entry review row "the shipped entry is unbuilt source: src/index.js" — `exports["."]` points into `src/`; legal, to be recorded deliberately, which is this section.

**Guard**: `pnpm run typecheck` covers the JS through checkJs (`jsconfig`-equivalent via tsconfig `checkJs`, strict green, CHANGELOG 0.0.4 治理面); `tests/client.test.js` and `tests/entry.test.js` cover the client face and the export surface; the release preflight whitelist gate runs against the packed tarball on every `v*` tag.

## Consequences

- The three rows above may be closed as "intentional deviation, ADR on file" in any diagnose/takeover report against this repository.
- Any change that weakens a guard (feature detection, pinned devDependency, checkJs/typecheck story, negative tests) voids the corresponding deviation and must reopen the row.
- This file lives outside the `files` whitelist (`docs/plugin-page.*.md` only): it is repository-internal governance and deliberately does not ship in the npm tarball.
