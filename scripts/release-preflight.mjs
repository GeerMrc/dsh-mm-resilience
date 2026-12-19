#!/usr/bin/env node
/**
 * Release pre-flight — release.yml runs this BEFORE the workflow creates
 * any side effect. The release chain packs, creates the GitHub Release,
 * and only then publishes; a tree that cannot publish must fail here, not
 * at `npm publish` with the release and its tag already in place.
 *
 * Tag mode (default, `release-preflight.mjs v0.1.0`) checks:
 *   - the pushed tag names the version package.json carries
 *   - the package is not private (the release commit removes "private")
 *   - that version is not already on npm
 *   - that version is not BELOW the highest published one (a version
 *     regression — or a name collision on someone else's package)
 *   - the npm package's GitHub owner matches package.json's repository
 *     (a mismatch is a likely name collision — versioning §1a)
 *   - outside CI, that the remote does not already carry this tag (the local
 *     pre-push check; local tag -> HEAD is checked by the review gate).
 *     In CI (`--ci`, as release.yml runs it) this check is skipped by design:
 *     the workflow was STARTED by this tag's push, so the remote necessarily
 *     has it — checking it there would reject every release at step one.
 *   - version-number governance (versioning §5 items 9-10): a version whose
 *     major.minor matches a host line the admission faces cover is flagged
 *     until the independence declaration is acknowledged (--ack-host-line);
 *     a number the CHANGELOG already carries in a second publish-style "##"
 *     heading is flagged until the reuse ruling is acknowledged
 *     (--ack-version-reuse). Both flags only move the failure into an
 *     explicit reminder — the declarations live in the ruling record.
 *   - every locale file is one the host can read (see "locale checks")
 *
 * Tarball mode (`release-preflight.mjs --tarball dist-artifacts/x.tgz`)
 * checks the PACKED ARTIFACT, not the source tree — the same whitelist
 * the release workflow asserts (a named meta.detail file missing from the
 * package is a HARD error with no README fallback; internal governance
 * docs must not leak):
 *   - every locale/<lang>.json of the source tree exists in the tarball
 *     (the host resolves the card THROUGH it: shipped card + unshipped
 *     locale = silent README fallback with every other gate green)
 *   - every locale meta.detail target exists in the tarball
 *   - every path package.json's `exports` points at exists in the tarball
 *     (a clean in one half's build can wipe the other half's output while
 *     tests and CI stay green — the dangling exports["./client"])
 *   - no template placeholder ships: any `<...>` in the packed text files is
 *     reported unless whitelisted (nine placeholders passed every
 *     gate because the skill's self-check regex only looked at four file
 *     types, Chinese-only)
 *   - no governance doc (decisions/, takeover/, dont-do.md, release-runbook.md) leaked
 *   - plus the same locale checks as tag mode
 *
 * Locale checks (both modes) mirror how the host reads a plugin's locale.
 * It reads it in two places — app-boot `readPluginMeta` for the plugin
 * list, plugin detail `localeDetail` for the intro card; verified on the
 * published 0.3.0-rc.1 (rules line-identical to 0.2.2-rc.5, M13 v0.8.0
 * re-verification) — and each problem below fails at least one:
 *   - the plugin list parses each file with plain JSON.parse on the utf8
 *     text, so a byte-order mark is REJECTED there (title, description and
 *     icon fail for every language); the card reader strips the mark;
 *   - a file name that is not a language id, a root / `meta` that is not an
 *     object, or a blank title / description: the plugin list's read throws
 *     for the whole plugin;
 *   - a file that does not parse fails both readers;
 *   - a `meta.detail` that is not a relative Markdown path makes the card
 *     section fail with Retry, with no README fallback;
 *   - a `meta.detail` pointing at another language's card (zh.json → en card)
 *     when its file name carries a language tag — the host reads it verbatim
 *     along the UI language chain;
 *   - a file the package `exports` does not list cannot be resolved by the
 *     plugin list at all, and the titles fall back to package.json.
 * zh-only is legal and is not reported: the card renders along the UI
 * language chain.
 *
 * Every problem is reported, then the process exits 1. The registry check
 * fails closed: an unreachable registry or unreadable remote stops the
 * run. That happens before any side effect, so a re-run is safe.
 *
 * @module release-preflight
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const REGISTRY = 'https://registry.npmjs.org'
const GOVERNANCE_LEAK = /^package\/docs\/(decisions\/|takeover\/|dont-do\.md|release-runbook\.md)/
/**
 * The identity/version tokens the templates ship with (the substitution list). A CHANGELOG entry
 * quoting a token it just replaced is history, not an unfilled placeholder: inside CHANGELOG
 * entries those GROUPS are exempt (V9-24). The exemption is per group, not per line — a
 * whole-line exemption would let a content placeholder ride a token-quoting line; content
 * placeholders (`<要点一>`, `<Point one>`…) still report, keeping this tarball scan the only gate
 * that covers CHANGELOG content placeholders (gate-check exempts the whole file by design: at
 * scaffold time an unfilled copy is the expected state there). Assembled from bare keys so a
 * substituted repo copy of this script never rewrites the list (same discipline as the diagnose
 * tool's TOKEN_KEYS).
 */
const TOKEN_KEYS = ['plugin-id', 'package-name', 'github-owner', 'repo-name', 'repo-url', 'form-id', 'pnpm-version', 'dsh-min', 'dsh-dev', 'cordis-dev-version', 'year', 'copyright holder']
const TOKEN_LITERALS = new Set(TOKEN_KEYS.map((k) => `<${k}>`))
/**
 * This repository's legitimate angle-bracket groups in shipped prose (the template's caller
 * duty — its own list ships empty): each is an anchored EXACT literal, so nothing broader than
 * the named spelling ever passes.
 *   - `<route>` — CHANGELOG quotes the official settings field path `providers.<route>.requestImagePixelBudget`
 *   - `<p>` — CHANGELOG prose names the HTML element the official help renderer emits
 *   - `<id>` — cordis.patch.yml's comment quotes the host loader error `patch: entry "<id>" not found`
 */
const REPO_PLACEHOLDER_ALLOWLIST = [/^<route>$/, /^<p>$/, /^<id>$/]
/** the host's rule for a locale file name (app-boot package-meta): letters, then optional subtags */
const LANGUAGE_ID = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/

/**
 * Decide whether the tree a tag points at can publish.
 * @param pkg - the package manifest the tag points at.
 * @param refName - the pushed ref, e.g. `v0.0.2`.
 * @param publishedVersions - versions found on npm, or undefined when the
 *  registry could not be read.
 * @param remoteTags - tags reported by `git ls-remote --tags origin`, or
 *  undefined when the remote could not be read. Ignored when `ci` is set.
 * @param ci - CI mode: the remote-tag check is skipped (the run was started
 *  by this tag's push, so the remote necessarily carries it).
 * @param publishedRepository - the `repository.url` of the npm packument, or
 *  undefined when unknown; a GitHub owner different from package.json's is
 *  reported as a likely name collision (versioning §1a). When omitted, the
 *  ownership check is skipped.
 * @returns the problems found; empty when the tree can publish.
 */
export function preflight(pkg, refName, publishedVersions, remoteTags, ci = false, publishedRepository = undefined) {
  const problems = []
  const tag = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(refName)
  if (tag === null) problems.push(`ref "${refName}" is not a release tag (expected v<semver>)`)
  else if (tag[1] !== pkg.version) problems.push(`tag "${refName}" names ${tag[1]} but package.json is ${pkg.version}`)
  if (pkg.private === true) problems.push('package.json is private — remove "private" in the release commit')
  if (publishedVersions === undefined) problems.push(`could not read ${REGISTRY} to check whether ${pkg.version} is already published`)
  else {
    if (publishedVersions.includes(pkg.version)) problems.push(`version ${pkg.version} is already published to npm`)
    const highest = [...publishedVersions].sort(compareSemver).at(-1)
    if (highest !== undefined && compareSemver(pkg.version, highest) < 0) {
      problems.push(`version ${pkg.version} is BELOW the highest published version ${highest} — a name collision or a version regression; verify npm ownership (versioning §1a) before releasing`)
    }
    const pkgOwner = githubOwner(pkg.repository?.url)
    const npmOwner = githubOwner(publishedRepository)
    if (pkgOwner !== undefined && npmOwner !== undefined && pkgOwner !== npmOwner) {
      problems.push(`npm package belongs to a different repository (${npmOwner}) than package.json (${pkgOwner}) — likely a NAME COLLISION; see versioning §1a`)
    }
  }
  if (!ci) {
    if (remoteTags === undefined) problems.push('could not read the git remote (git ls-remote --tags origin) to check for an existing tag')
    else if (remoteTags.some((ref) => ref.replace(/refs\/tags\//, '').replace(/\^\{\}$/, '') === refName)) problems.push(`tag "${refName}" already exists on the git remote — tags are immutable, do not re-push`)
  }
  return problems
}

/** Semver precedence as a comparator: numeric triple first, then the
 *  prerelease-below-release rule (0.1.0-rc.1 < 0.1.0); prerelease strings
 *  compare lexically, which is enough to pick the highest published line. */
function compareSemver(a, b) {
  const [coreA, preA] = String(a).split('-')
  const [coreB, preB] = String(b).split('-')
  const na = coreA.split('.').map(Number)
  const nb = coreB.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const d = (na[i] || 0) - (nb[i] || 0)
    if (d !== 0) return d
  }
  if (preA === preB) return 0
  if (preA === undefined) return 1
  if (preB === undefined) return -1
  return preA < preB ? -1 : 1
}

/** The GitHub owner of a `git+https://github.com/<owner>/<repo>...` style
 *  repository URL (owner is case-insensitive on GitHub), or undefined when the
 *  URL is absent or not a GitHub repository. */
function githubOwner(url) {
  if (typeof url !== 'string') return undefined
  return /github\.com[/:]([^/]+)\//.exec(url)?.[1]?.toLowerCase()
}

/**
 * Version-number governance, host-line half (versioning §5 item 9): a plugin on its own 0.x
 * ladder periodically lands on the same major.minor as a host line its admission faces cover,
 * and readers then read the bump as a host-version sync. engines.dsh is the dictating field;
 * without it the dsh-family peerDependencies carry admission. Every version literal in the
 * ranges contributes its major.minor — a still-supported old host line counts too, because the
 * reader-confusion risk is the pairing, not the intent.
 * @param pkg - the parsed package.json of the source tree.
 * @param ack - the --ack-host-line acknowledgement: the collision stops being a problem and
 *  becomes the caller's reminder duty (the ruling record carries the independence declaration).
 * @returns the problems found; empty when the version line is clear of every host line, or acknowledged.
 */
export function hostLineCollision(pkg, ack = false) {
  if (ack) return []
  const problems = []
  const mine = /^(\d+\.\d+)\./.exec(String(pkg?.version ?? ''))
  if (mine === null) return problems
  const ranges = []
  if (typeof pkg?.engines?.dsh === 'string') ranges.push(pkg.engines.dsh)
  else {
    for (const [name, range] of Object.entries(pkg?.peerDependencies ?? {})) {
      if ((name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-')) && typeof range === 'string') ranges.push(range)
    }
  }
  const lines = new Set()
  for (const range of ranges) {
    for (const literal of range.matchAll(/(\d+)\.(\d+)\.\d+/g)) lines.add(`${literal[1]}.${literal[2]}`)
  }
  if (lines.has(mine[1])) {
    problems.push(`version ${pkg.version} shares its major.minor (${mine[1]}) with a host line the admission faces cover — unless this IS a host-version sync, the ruling record must carry the independence declaration (versioning §5 item 9); acknowledge with --ack-host-line`)
  }
  return problems
}

/**
 * Version-number governance, reuse half (versioning §5 item 10): a number the repository itself
 * already used — an archived internal batch number, a revoked draft — collides in CHANGELOG as a
 * second publish-style level-2 heading. The release entry for the version being tagged appears
 * exactly once in a healthy tree, so two is reuse, not refresh. Only `##` headings count:
 * deeper headings quoting the number are prose, covered by the item's human half.
 * @param changelogText - the CHANGELOG text of the source tree.
 * @param version - the version being tagged (package.json form, no `v`).
 * @param ack - the --ack-version-reuse acknowledgement: reuse stops being a problem and becomes
 *  the caller's reminder duty (the ruling record carries the reuse ruling or the renumber).
 * @returns the problems found; empty when the number is fresh, or acknowledged.
 */
export function changelogVersionDup(changelogText, version, ack = false) {
  if (ack) return []
  const problems = []
  const carried = [...String(changelogText).matchAll(/^##[^\n]*?\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/gm)].map((m) => m[1])
  const uses = carried.filter((v) => v === version).length
  if (uses > 1) {
    problems.push(`CHANGELOG carries ${uses} publish-style headings for ${version} — the repository already used this number; reuse needs an explicit ruling or a renumber, never a silent second entry (versioning §5 item 10); acknowledge with --ack-version-reuse`)
  }
  return problems
}

/**
 * Why a `meta.detail` value is not acceptable to the host (plugin detail `detailPath`), or
 * undefined when it is.
 * @param value - the `meta.detail` value as parsed.
 * @returns the rule the value breaks, in the host's words, or undefined when it breaks none.
 */
export function detailRule(value) {
  if (typeof value !== 'string' || value.trim() === '') return 'must be a non-empty string'
  if (value.includes('\\') || /^[A-Za-z][A-Za-z\d+.-]*:/u.test(value) || value.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) return 'must be a relative path inside the package'
  if (!/\.(?:md|markdown)$/iu.test(value)) return 'must name a Markdown file'
  return undefined
}

/**
 * The files a package `exports` field does not let the host resolve as subpaths. The plugin list
 * resolves each locale file THROUGH the exports field; once package.json has one, a subpath it
 * does not list cannot be resolved.
 * @param exportsField - package.json `exports`.
 * @param files - repo-relative posix paths, e.g. `locale/zh.json`.
 * @returns the files no exports key covers; empty when all are covered, or when there is no
 *  exports field (subpaths then resolve by path).
 */
export function unexportedFiles(exportsField, files) {
  if (exportsField === undefined) return []
  const keys = typeof exportsField === 'object' && exportsField !== null && !Array.isArray(exportsField) ? Object.keys(exportsField) : ['.']
  return files.filter((file) => {
    const subpath = `./${file}`
    return !keys.some((key) => key.includes('*')
      ? new RegExp('^' + key.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(subpath)
      : key === subpath)
  })
}

/** Registry facts for one package in a single packument fetch: `versions`
 *  ([]) when never published) and `repository` (the packument's
 *  `repository.url`, undefined when absent); the whole result is undefined
 *  when the registry could not be read (fail-closed upstream). */
async function packageInfo(name) {
  try {
    const response = await fetch(`${REGISTRY}/${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(30_000) })
    if (response.status === 404) return { versions: [], repository: undefined }
    if (!response.ok) return undefined
    const packument = await response.json()
    return { versions: Object.keys(packument.versions ?? {}), repository: packument.repository?.url }
  } catch {
    return undefined
  }
}

/** Tags on the git remote: list of refs, or undefined when unreadable. */
async function remoteTags() {
  try {
    // cwd is the package directory: run from anywhere else (another repo, a
    // bare shell) `origin` would be someone else's remote, or none
    const cwd = fileURLToPath(new URL('..', import.meta.url))
    const { stdout } = await execFileAsync('git', ['ls-remote', '--tags', 'origin'], { cwd, timeout: 30_000 })
    return stdout.split('\n').map((line) => line.trim()).filter((line) => line.length > 0).map((line) => line.split('\t')[1]).filter((ref) => ref !== undefined)
  } catch {
    return undefined
  }
}

/**
 * Tarball whitelist verification as a PURE function of the entry list.
 * @param tarballEntries - `tar -tzf` lines (e.g. `package/docs/...`).
 * @param localeFiles - `locale/<lang>.json` names present in the source tree.
 * @param detailTargets - locale meta.detail paths collected from the source tree.
 * @param exportTargets - every path package.json's `exports` field names (with
 *  glob patterns resolved against the source tree by the caller).
 * @returns the problems found; empty when the tarball passes.
 */
export function verifyTarball(tarballEntries, localeFiles, detailTargets, exportTargets = [], placeholderScan = null, whitelist = []) {
  const problems = []
  const entries = new Set(tarballEntries)
  for (const file of localeFiles) {
    if (!entries.has(`package/${file}`)) problems.push(`"${file}" exists in the source tree but is missing from the tarball (the host resolves the intro card through it — silent README fallback)`)
  }
  for (const target of detailTargets) {
    if (!entries.has(`package/${target}`)) problems.push(`meta.detail target "${target}" missing from the tarball (hard error, no README fallback)`)
  }
  for (const entry of tarballEntries) {
    if (GOVERNANCE_LEAK.test(entry)) problems.push(`internal governance doc leaked into the tarball: ${entry}`)
  }
  for (const target of exportTargets) {
    if (!entries.has(`package/${target}`)) problems.push(`exports points at "${target}" but the tarball does not contain it — a build half wiped the other half's output while every local gate stayed green`)
  }
  // a files-whitelist entry the tarball lacks: either a directory npm always empties or a copy
  // step that was skipped — both ship less than the manifest promises
  for (const raw of whitelist) {
    const entry = raw.replace(/^\.\//, '').replace(/\/+$/, '')
    if (entry === '' || entry.includes('*')) continue
    const exact = entries.has(`package/${entry}`)
    const under = [...entries].some(e => e.startsWith(`package/${entry}/`))
    if (!exact && !under) problems.push(`files whitelist names "${entry}" but the tarball contains nothing under it`)
  }
  if (placeholderScan !== null) for (const hit of placeholderScan) problems.push(`placeholder shipped: ${hit}`)
  return problems
}

/**
 * The manifest's own `description` (and `name`) as shipped prose: a placeholder there renders
 * verbatim in the plugin list (zh-only repositories fall back to it). The rest of package.json is
 * exempt — its angle brackets are exports-condition syntax.
 * @param pkg - the parsed package.json of the source tree.
 * @returns the placeholder problems found, empty when clean.
 */
export function manifestProsePlaceholders(pkg) {
  const problems = []
  for (const field of ['name', 'description']) {
    const value = pkg[field]
    if (typeof value !== 'string') continue
    for (const m of value.matchAll(/<[^<>\n]{1,200}>/g)) problems.push(`package.json ${field} ships a placeholder: ${m[0]}`)
  }
  return problems
}

/**
 * Placeholders left in the packed text files. The skill's documented self-check
 * covers the source tree with a Chinese-only regex over four file types; the TARBALL is what
 * ships, so this scans every packed text file for ANY `<...>` group and reports each against a
 * whitelist of legitimate angle-bracket uses (TS generics and JSX live in .ts/.tsx sources that
 * are not packed from the standard layout — when they are, the caller passes extra whitelist
 * patterns). The 200-char cap is the template's own longest placeholder (~110) plus headroom:
 * an earlier 80 cap let the three longest English template placeholders ship unreported
 * (V9-02); anything longer than 200 is prose, not a placeholder.
 * @param readFile - `(entry) => string` for a `package/<path>` entry.
 * @param entries - the tarball entry list.
 * @param whitelist - regexes; a hit containing a match is not reported.
 * @returns the placeholder hits, `file:line: <...>` strings.
 */
export async function scanPlaceholders(readFile, entries, whitelist = []) {
  const hits = []
  for (const entry of entries) {
    // extension-less text files (LICENSE, README in odd layouts) are scanned too
    if (!/\.(?:md|json|ya?ml|html|txt)$/.test(entry) && !/^(?:package\/)?(LICEN[SC]E|README|NOTICE|COPYING)/i.test(entry.replace(/^package\//, ''))) continue
    if (GOVERNANCE_LEAK.test(entry)) continue
    if (entry === 'package/package.json') {
      // the manifest's exports conditions are spec syntax; its description is still prose that
      // ships to the plugin list (zh-only repos fall back to it) — checked on its own below
      continue
    }
    const text = await readFile(entry)
    const lines = text.split('\n')
    const isChangelog = /(^|\/)CHANGELOG/i.test(entry.replace(/^package\//, ''))
    for (let i = 0; i < lines.length; i++) {
      for (const m of lines[i].matchAll(/<[^<>\n]{1,200}>/g)) {
        if (whitelist.some(re => re.test(m[0]))) continue
        if (isChangelog && TOKEN_LITERALS.has(m[0])) continue
        hits.push(`${entry.replace(/^package\//, '')}:${i + 1}: ${m[0]}`)
      }
    }
  }
  return hits
}

/**
 * Every locale json of the source tree, the meta.detail targets they name, and the problems that
 * make the HOST fail on a file (see "Locale checks" in the module doc). A problem is itself
 * reported and the file is left out of the later comparisons: treating "could not parse" as
 * "no such file" would let a broken package pass.
 * @param exportsField - package.json `exports`, read once by the caller.
 * @returns the locale files, the detail targets, and the problems found.
 */
function localeManifestOfTree(exportsField) {
  const localeFiles = []
  const detailTargets = []
  const problems = []
  let dir
  try {
    dir = readdirSync(new URL('../locale', import.meta.url)).sort()
  } catch {
    return { localeFiles, detailTargets, problems } // no locale dir -> nothing to resolve; the plugin ships README only
  }
  for (const file of dir) {
    if (!file.endsWith('.json')) continue
    const resource = `locale/${file}`
    localeFiles.push(resource)
    if (!LANGUAGE_ID.test(file.slice(0, -5))) {
      problems.push(`${resource} is not named as a language id — the host's plugin-list read fails for the whole plugin`)
      continue
    }
    const raw = readFileSync(new URL(`../${resource}`, import.meta.url), 'utf8')
    if (raw.charCodeAt(0) === 0xFEFF) {
      problems.push(`${resource} starts with a byte-order mark — the plugin list parses it with plain JSON.parse, which rejects one; save it as UTF-8 without BOM`)
      continue
    }
    let meta
    try {
      const parsed = JSON.parse(raw)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('its root must be an object')
      meta = parsed.meta
    } catch (error) {
      problems.push(`${resource} is not valid JSON (${error?.message ?? 'parse error'}) — the intro card cannot resolve through it`)
      continue
    }
    if (meta === undefined) continue
    if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) {
      problems.push(`${resource}: meta must be an object — the host's plugin-list read fails for the whole plugin`)
      continue
    }
    for (const field of ['title', 'description']) {
      const value = meta[field]
      if (value !== undefined && (typeof value !== 'string' || value.trim() === '')) problems.push(`${resource}: meta.${field} must be a non-empty string — the host's plugin-list read fails for the whole plugin`)
    }
    if (meta.detail === undefined) continue
    const rule = detailRule(meta.detail)
    if (rule !== undefined) problems.push(`${resource}: meta.detail ${rule} (${JSON.stringify(meta.detail)}) — the intro-card section would fail with Retry, with no README fallback`)
    else {
      // the host reads meta.detail VERBATIM along the UI language chain: a zh.json pointing at
      // the en card shows English to zh readers with every other gate green (A2-F03)
      const tag = /\.([A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*)\.(?:md|markdown)$/i.exec(meta.detail)?.[1]?.toLowerCase()
      if (tag !== undefined && tag !== file.slice(0, -5).toLowerCase()) {
        problems.push(`${resource}: meta.detail points across languages (${resource} → ${meta.detail}) — the host reads it verbatim along the UI language chain`)
      }
      detailTargets.push(meta.detail)
    }
  }
  for (const file of unexportedFiles(exportsField, localeFiles)) problems.push(`${file} is not exported — package.json has an exports field that does not list it, and the plugin list resolves locale files through it (add "./locale/*.json": "./locale/*.json")`)
  return { localeFiles, detailTargets: [...new Set(detailTargets)], problems }
}

/** `tar -tzf` entry list of one tarball. */
async function tarballEntries(path) {
  if (!existsSync(path)) throw new Error(`tarball not found: ${path}`)
  const { stdout } = await execFileAsync('tar', ['-tzf', path], { timeout: 30_000 })
  return stdout.split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
}

// Import-safe: pin these exports with tests in your repo's tests/ directory, so the CLI only
// runs when executed as a script. realpath on BOTH sides: invoked through a symlinked path
// (macOS /tmp, workspace links) argv[1] keeps the link while import.meta.url is canonical — a
// raw comparison is false there and this file would exit 0 with no output at all. When this
// file is IMPORTED, argv[1] is the importer's path (or undefined under `node -e`), which
// never realpath-equals this file — guarded, because realpathSync(undefined) throws.
const invokedAsScript = typeof process.argv[1] === 'string' && existsSync(process.argv[1])
  && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
if (invokedAsScript) {
  try {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const locale = localeManifestOfTree(pkg.exports)
  const problems = [...locale.problems]
  // every file the exports field POINTS AT must be packed (the values, not the keys);
  // `*` patterns in a value are expanded against the tree, root level only (the wild shapes)
  const exportTargets = []
  const collect = value => {
    if (typeof value === 'string') {
      const target = value.replace(/^\.\//, '')
      if (target.includes('*')) {
        const prefix = target.slice(0, target.indexOf('*'))
        const suffix = target.slice(target.lastIndexOf('*') + 1)
        for (const file of readdirSync(new URL('../', import.meta.url))) {
          if (file.startsWith(prefix) && file.endsWith(suffix)) exportTargets.push(file)
        }
      } else if (target !== '') exportTargets.push(target)
    } else if (value !== null && typeof value === 'object') for (const inner of Object.values(value)) collect(inner)
  }
  if (typeof pkg.exports === 'object' && pkg.exports !== null && !Array.isArray(pkg.exports)) {
    for (const key of Object.keys(pkg.exports)) {
      if (key === '.') continue // the entry itself: covered by the whitelist rows above
      collect(pkg.exports[key])
    }
  }
  const tarballMode = process.argv[2] === '--tarball'
  if (tarballMode) {
    const tarball = process.argv[3] ?? ''
    if (tarball === '') {
      console.error('release pre-flight: --tarball needs a path')
      process.exit(1)
    }
    const tarEntries = await tarballEntries(tarball)
    // placeholders in shipped prose: <中文副标>/<Settings form title>/… — anything the
    // substitution step missed ships verbatim to users (this repo's allowlist: the three
    // documented legitimate groups above)
    const placeholders = await scanPlaceholders(async (e) => (await execFileAsync('tar', ['-xOzf', tarball, e], { timeout: 30_000 })).stdout, tarEntries, REPO_PLACEHOLDER_ALLOWLIST)
    placeholders.push(...manifestProsePlaceholders(pkg))
    problems.push(...verifyTarball(tarEntries, locale.localeFiles, locale.detailTargets, exportTargets, placeholders, Array.isArray(pkg.files) ? pkg.files : []))
    if (problems.length > 0) {
      for (const problem of problems) console.error(`release pre-flight: ${problem}`)
      process.exit(1)
    }
    console.log(`release pre-flight: tarball ok — ${tarball}`)
  } else {
    const ci = process.argv[2] === '--ci'
    const refName = ci ? (process.argv[3] ?? '') : (process.argv[2] ?? '')
    const info = await packageInfo(pkg.name)
    problems.push(...preflight(pkg, refName, info?.versions, ci ? [] : await remoteTags(), ci, info?.repository))
    // versioning §5 items 9-10 — flags turn a collision into an explicit reminder duty, never a
    // silent pass; the declarations live in the ruling record, not in this process
    const ackHostLine = process.argv.includes('--ack-host-line')
    const ackVersionReuse = process.argv.includes('--ack-version-reuse')
    problems.push(...hostLineCollision(pkg, ackHostLine))
    const changelogUrl = new URL('../CHANGELOG.md', import.meta.url)
    if (existsSync(changelogUrl)) problems.push(...changelogVersionDup(readFileSync(changelogUrl, 'utf8'), pkg.version, ackVersionReuse))
    if (ackHostLine) console.error('release pre-flight: --ack-host-line — confirm the ruling record carries the independence declaration (versioning §5 item 9)')
    if (ackVersionReuse) console.error('release pre-flight: --ack-version-reuse — confirm the ruling record carries the reuse ruling or the renumber (versioning §5 item 10)')
    if (problems.length > 0) {
      for (const problem of problems) console.error(`release pre-flight: ${problem}`)
      process.exit(1)
    }
    console.log(`release pre-flight: ok — ${pkg.name}@${pkg.version} (${refName})`)
  }
  } catch (error) {
    // An unreadable manifest or tarball is a failure, not a crash to be piped away: a release
    // gate that dies with a stack trace reads as "something else broke" and gets retried blind.
    console.error(`release pre-flight: could not run — ${error?.message ?? error}`)
    process.exit(1)
  }
}
