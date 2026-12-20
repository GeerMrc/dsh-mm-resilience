# dsh-mm-resilience (developer documentation)

> **Document split**: the plugin page shows [docs/plugin-page.zh.md](docs/plugin-page.zh.md) (named by the locale `meta.detail`; an English UI reads [docs/plugin-page.en.md](docs/plugin-page.en.md)); this README is for development and acceptance.
>
> **Language authority**: this file mirrors `README.md` (Chinese), which is the factual source of truth; when the two disagree, the Chinese file wins. Version line: v0.0.4 (DSH 0.2.2–0.3.x dual-line compatible). Repository default branch: main.

A third-party plugin for the DSH desktop client (verified on 0.2.2-rc.5): **image parse-archive-reuse** — every image is parsed once when it first enters the session, then archived and tagged; all subsequent requests re-send zero image bytes, eliminating the "multimodal gateway failure wedges the session" fault class at the root ([fault report](docs/fault-report-session-0e2f3132.md), zh). The pixel budget and the per-message describe cap take over the official defaults (configurable, restorable); multi-image parse concurrency is configurable; archived originals are re-viewable on demand via `mm_view_image`.

## How it works (pure prevention, zero remediation)

```
paste ──pre-step──▶ image block tagged offloaded:true (bubble identical to native DSH)
                   + machine description on a collapsed parse-record row
                          │
all later requests ◀── projectOffloadedImages: image bytes → official placeholder text
                          │
explicit model/user re-view ──▶ mm_view_image tool (original attached exactly once on the next request)
                          │
next pre-step ──▶ logged surface replace clears the pixels
```

- **Parse once**: at paste time, one single-image describe call goes through the session's currently selected model (no separate route — a non-multimodal model means parsing unavailable and an archive without description, which is the official correct behavior), with bounded concurrency, a per-call timeout, a hard total budget, and attachmentId caching. Failure = archive without description; sending is never blocked.
- **Reuse forever**: the persisted user/message records are the archive; re-pasting the same image hits the same attachmentId cache directly.
- **On-demand re-view**: `mm_view_image(attachmentId)` (unlike the native `read_image`, which reads file paths, this tool views pasted images by in-session attachmentId); exposed on image-capable routes only; pixels ride the first request after the call exactly once and are cleared before the next one (at most one extra round after a restart).
- **Master switch = the official on/off toggle at the plugin page's top-right (symmetric takeover/handover)**: install/enable = takeover — absent pixel-budget rows are auto-filled onto pi-ai routes (including routes added later on the model page; existing explicit values untouched); disable/uninstall = automatic handover — rows still equal to the plugin's applied `requestImagePixelBudget` value are cleared and every route returns to the official default (your own distinct values on the model page survive as-is); re-enabling retakes over with settings intact.

## Settings (config quick reference)

Settings card at the plugin page (Plugins → dsh-mm-resilience), official flat style: one single settings area, three fields, inline hover info per label, official save bar. Defaults equal the DSH official defaults (installing leaves behavior numerically identical); no "overridden" badge — the Restore-default control appears only while the current value differs from the official default.

| Setting (config key) | Default (= official) | Description |
|---|---|---|
| Image pixel budget (`maxImagePixels`) | 2048×2048 = 4,194,304 (official `requestImagePixelBudget` default) | Takes over the official parameter: saving writes it onto every current pi-ai route; Restore default also clears the per-route override values back to the official default |
| Per-message describe cap (`maxDescribedPerMessage`) | 20 (official `maxImagesPerMessage` default) | The first N images per message get machine descriptions; the rest archive only (still re-viewable); lowering saves parse time and cost |
| Multi-image parse concurrency (`describeConcurrency`) | 4 | Concurrent parse calls for a multi-image paste (1–8); the main request goes out only after all parses finish, never racing the session model |

Full disclosure lives in each field's inline hover info and hint (the pixel cap is ceilinged at 2048×2048, DeepSeek-native routes are not overridden, and after changing routes on the model page, edit the value → Save to re-apply it to all routes).

## Install / uninstall

The npm package name is `dsh-mm-resilience` (bare, no scope; npm page https://www.npmjs.com/package/dsh-mm-resilience). Releases publish the packed tarball: `npm publish ./dist-artifacts/dsh-mm-resilience-*.tgz` (bare name; also attached to the GitHub Release).

```sh
# Install into the desktop profile (by npm package name; a versioned tarball URL works too)
dsh plugin --profile desktop add dsh-mm-resilience
# Dev link form (repo already cloned locally):
#   ~/.dsh/profiles/desktop/package.json: dependencies add "dsh-mm-resilience": "link:/Volumes/IPFSJK/Zcode/dsh-mm-resilience"
#   dsh.profile.bundles add "dsh-mm-resilience"; then pnpm install and fully restart DSH
```

Uninstall = `dsh plugin --profile desktop remove dsh-mm-resilience` (or removing the two link entries + `pnpm install` + restart). The DSH client itself (/Applications) is never modified.

## Development

```sh
pnpm install
pnpm test        # node --test (contract gates / unit / contract-fidelity integration / client smoke / real official form-model repro + coverage rules + handover suite)
pnpm run typecheck
```

- `src/` host half: config / blocks (hybrid rewrite) / describe (bounded describe channel) / egress (pruner-mode clearing) / tool / index (pre-step wiring)
- `client/index.js` prebuilt factory file (classic script; the card reuses official ui-primitives components throughout)
- `docs/design-decisions.md` all design rulings and evidence

## Release discipline

Version line v0.0.4 (DSH 0.2.2–0.3.x dual-line compatible); remote at [github.com/GeerMrc/dsh-mm-resilience](https://github.com/GeerMrc/dsh-mm-resilience) (default branch main). Releases are tag-triggered OIDC automatic publishes: push a `v*` tag → [release.yml](.github/workflows/release.yml) (test → pack → preflight whitelist gate → GitHub Release → npm publish); zero manual steps since v0.0.3. Version discipline = four-way agreement (local `package.json` = GitHub remote = tag = npm) and the preflight gate must pass before publishing. See [CHANGELOG](CHANGELOG.md) for changes.
