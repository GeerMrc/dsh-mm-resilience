/**
 * Ambient declaration for the host-ambient `@deepseek-ai/dsh-client-store`,
 * passed to pretest's tsc as a second input so the REAL official form-model
 * source (which imports `createSnapshotStore` as a value) keeps typechecking
 * after the dsh-client-store devDep removal (F2 dead-pin cleanup) — the
 * primitives tarball itself declares no dependency on the store because hosts
 * provide it ambiently. Mirrors the official contract at dsh-v0.3.0-rc.1
 * `packages/client/store/src/client/{index,contract}.ts`; runtime
 * counterpart: tests/stubs/dsh-client-store.js.
 *
 * @module dsh-mm-resilience/tests/stubs/dsh-client-store
 */
declare module '@deepseek-ai/dsh-client-store' {
  /** Minimal observable snapshot source. */
  interface ObservableSnapshot<T> {
    /** Read the cached snapshot reference. */
    getSnapshot(): T
    /**
     * Subscribe to snapshot invalidation.
     * @param fn - invalidation callback.
     * @returns unsubscribe function.
     */
    subscribe(fn: () => void): () => void
  }
  /** Writable snapshot store (bare data face). */
  export interface SnapshotStore<T> extends ObservableSnapshot<T> {
    /**
     * Mutate the state through an immer draft.
     * @param mutator - draft mutator.
     */
    update(mutator: (draft: T) => void): void
    /**
     * Replace the state wholesale.
     * @param next - next state.
     */
    set(next: T): void
  }
  /**
   * Create a snapshot store.
   * @param init - initial state.
   * @param opts - flush mode and opt-in persistence.
   * @returns the store.
   */
  export function createSnapshotStore<T>(
    init: T,
    opts?: { flush?: 'raf' | 'sync'; persist?: { name: string } },
  ): SnapshotStore<T>
}
