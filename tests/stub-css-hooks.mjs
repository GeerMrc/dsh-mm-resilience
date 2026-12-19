/**
 * Module resolve hooks for running the REAL ui-primitives bundle under plain
 * node (real-SettingsFormModel repro/tests). Loaded in the loader thread via
 * `register()` from stub-css-loader.mjs (node --import form; the legacy
 * --experimental-loader flag printed a removal warning on every run).
 *
 * The published bundle imports every component's dependencies eagerly while
 * relying on host hoisting, so: resolvable modules load for real; bare
 * specifiers that fail to resolve (shiki/katex/anser/diff/... — components
 * the card never executes) and all `.css` imports stub to empty modules. The
 * host-ambient `@deepseek-ai/dsh-client-store` (no devDep since the F2
 * dead-pin cleanup; the official form-model imports it as a value) redirects
 * to a named-export stub file, because the generic empty-module stub cannot
 * satisfy named imports at link time.
 *
 * @module dsh-mm-resilience/tests/stub-css-hooks
 */
const STUB = { url: 'data:text/javascript,export default {}', shortCircuit: true }

// Host-ambient store dependency of the compiled official form-model; see
// tests/stubs/dsh-client-store.js for the contract and its official anchor.
const STORE_STUB = { url: new URL('./stubs/dsh-client-store.js', import.meta.url).href, shortCircuit: true }

// Markdown/syntax-highlight families: eagerly evaluated by the bundle but
// never executed by the card's components (and version-skewed transitively).
const PRE_STUBBED = [/^micromark/, /^mdast/, /^hast/, /^unist/, /^vfile/, /^markdown-it/, /^katex/, /^shiki/, /^@shikijs\//, /^anser/, /^diff/, /^refractor/, /^starry-night/, /^highlight/]

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('data:')) return nextResolve(specifier, context)
  if (specifier === '@deepseek-ai/dsh-client-store') return STORE_STUB
  if (PRE_STUBBED.some((pattern) => pattern.test(specifier))) return STUB
  try {
    const resolved = await nextResolve(specifier, context)
    if (resolved.url.endsWith('.css')) return STUB
    return resolved
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND' && !specifier.startsWith('.') && !specifier.startsWith('/')) {
      return STUB
    }
    throw error
  }
}
