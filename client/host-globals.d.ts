/**
 * Ambient browser globals for the prebuilt client half. client/index.js is a
 * classic script served verbatim by ClientModuleRegistry, while the repo
 * typecheck program is node-only (no DOM lib), so the two host globals the
 * file touches are declared here. The `require` the host loader hands the
 * factory deliberately returns `any`: it is the classic-script module seam
 * whose contract is exercised at runtime by tests/client.test.js and
 * tests/repro-form-model.test.js, not statically knowable in this program.
 */
declare var window: {
  __ModuleLoader__: {
    load(registration: {
      id: string
      factory: (require: (specifier: string) => any) => unknown
    }): void
  }
}

declare var document: {
  createElement(tag: string): {
    dataset: Record<string, string>
    textContent: string
    remove(): void
  }
  head: { append(node: unknown): void }
}
