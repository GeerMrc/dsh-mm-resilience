/**
 * Patch + package-meta contract, ported from the dsh-plugin-dev skill's
 * vitest templates (templates/tests/patch.spec.ts + package-meta.spec.ts)
 * to node:test form. Difference-face against contract.test.js (which keeps
 * the rc.3 exemplar manifest/exports/locale faces): this file adds the
 * block-scoped insert-envelope binding, the generic disabled-row rule, the
 * three-leg identity's client leg, the tarball whitelist entries, and the
 * D3 engines.dsh dual declaration. Already locked there and NOT repeated
 * here: exports keys `./client`/`./locale/*.json`, locale meta
 * title/description, and meta.detail target existence.
 *
 * @module dsh-mm-resilience/tests/contract-patch.test
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
/** @param {string} rel */
const read = (rel) => readFileSync(path.join(root, rel), 'utf8')

const patch = read('cordis.patch.yml')
const pkg = JSON.parse(read('package.json'))

/**
 * `name:` value of the first row inside the insert envelope, unquoted —
 * the first two legs of the three-leg identity live in the patch file.
 *
 * @returns {string | undefined}
 */
function insertName() {
  // `(?:^|\n)` anchors the envelope to a line start (a commented
  // `# - insert:` must not be read as the envelope) while keeping `$` at
  // end-of-input — with the m flag `$` would match any line end and cut the
  // block off after its first row.
  const block = /(?:^|\n)- insert:\s*\n([\s\S]*?)(?=\n- |\s*$)/.exec(patch)?.[1]
  const name = /^\s*-\s*id:\s*\S+\s*\n\s*name:\s*(.+?)\s*$/m.exec(block ?? '')?.[1]
  return name?.replace(/^['"]|['"]$/g, '')
}

test('cordis.patch.yml: plugin row rides the insert envelope and its name equals the package name', () => {
  // A bare new row would be treated as an override of an existing entry id
  // and fail admission with `patch: entry "<id>" not found`. Line-anchored
  // (`^` + m): a commented-out `# - insert:` still contains the substring,
  // and the envelope must not be read out of a comment.
  assert.match(patch, /^- insert:\s*\n\s*- id:\s*\S+\s*\n\s*name:\s*\S+/m)
  const name = insertName()
  assert.equal(typeof name, 'string', 'insert row carries no name')
  assert.equal(name, pkg.name, 'insert row name must equal package.json name')
})

test('cordis.patch.yml: only ui-settings-* rows may be disabled (generic over future rows)', () => {
  // Zero disabled rows today; any row added later with `disabled: true`
  // must be a pure edit surface (ui-settings-*). Official runtime service
  // rows are never disabled — disabling the bundle is the one and only off
  // switch, restoring the built-ins.
  const blocks = patch.split(/(?=^- )/m).filter((block) => block.startsWith('- '))
  for (const block of blocks) {
    const id = /^- id:\s*(\S+)/m.exec(block)?.[1]
    if (id === undefined) continue // insert envelope or a block without a row id
    const disabled = /^  disabled:\s*true/m.test(block)
    if (disabled) {
      assert.match(id, /^ui-settings-/, `disabled row "${id}" is not a ui-settings-* edit surface`)
    }
  }
})

test('three-leg identity: client registration id literal equals the package name', () => {
  // Third leg (the first two are pinned by the insert-envelope test above
  // through insertName() === pkg.name): the prebuilt client registers
  // under the package name — a mismatch surfaces as a stranger/duplicate
  // entry on the Plugins page.
  const client = read('client/index.js')
  const clientId = /__ModuleLoader__\.load\(\{\s*\n\s*id:\s*(['"])([^'"]+)\1/.exec(client)?.[2]
  assert.equal(typeof clientId, 'string', 'client half carries no __ModuleLoader__ registration id')
  assert.equal(clientId, pkg.name, 'client registration id must equal package.json name')
})

test('package.json files whitelist ships the card surfaces', () => {
  // The host resolves the plugin card through locale/<lang>.json and reads
  // meta.detail verbatim; a whitelist that ships the package but not these
  // entries silently falls back (README for detail, package.json for
  // titles) with every other gate green.
  const files = /** @type {string[]} */ (pkg.files)
  for (const entry of ['locale', 'docs/plugin-page.zh.md', 'docs/plugin-page.en.md', 'cordis.patch.yml']) {
    assert.ok(files.includes(entry), `files whitelist must list "${entry}"`)
  }
})

test('engines.dsh is declared and equals the dsh-llm peer range', () => {
  // D3 dual declaration (engines.dsh + peer dsh-llm, same range): the host
  // admits on either face, so the two must drift together.
  const engines = /** @type {{ dsh?: string }} */ (pkg.engines)
  const peer = /** @type {{ '@deepseek-ai/dsh-llm'?: string }} */ (pkg.peerDependencies)
  assert.equal(typeof engines.dsh, 'string', 'engines.dsh must be declared')
  assert.equal(engines.dsh, peer['@deepseek-ai/dsh-llm'], 'engines.dsh and the dsh-llm peer range must stay equal')
})
