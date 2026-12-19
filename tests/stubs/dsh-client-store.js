/**
 * Test-only stand-in for the host-ambient `@deepseek-ai/dsh-client-store`,
 * fed to the REAL compiled official form-model by tests/stub-css-loader.mjs
 * after the dsh-client-store devDep removal (F2 dead-pin cleanup): the
 * official form-model imports `createSnapshotStore` as a value, and the
 * package is host-ambient (the primitives tarball declares no dependency on
 * it), so the bench supplies it exactly as it supplies react and the
 * presentational half of the primitives barrel.
 *
 * Semantics mirror the official sync-flush path (dsh-v0.3.0-rc.1
 * `packages/client/store/src/client/index.ts` `createSnapshotStore`, default
 * flush 'sync'): `set` replaces the state wholesale and notifies subscribers
 * synchronously; `subscribe` returns its disposer. Only the members the
 * form-model and card consume (set/subscribe/getSnapshot) are provided; the
 * bench never subscribes during notification.
 *
 * @module dsh-mm-resilience/tests/stubs/dsh-client-store
 */

/**
 * Minimal snapshot store on the official sync-flush contract.
 * @param {unknown} init - initial state.
 * @returns {{ set(next: unknown): void, subscribe(listener: () => void): () => void, getSnapshot(): unknown }} the store (set/subscribe/getSnapshot).
 */
export function createSnapshotStore(init) {
  let state = init
  const listeners = new Set()
  return {
    /**
     * @param {unknown} next
     */
    set(next) {
      state = next
      for (const listener of listeners) listener()
    },
    /**
     * @param {() => void} listener
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot() {
      return state
    },
  }
}
