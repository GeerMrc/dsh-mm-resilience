/**
 * Test-only loader registration entry (node --import form). Registers the
 * resolve hooks in stub-css-hooks.mjs; see that file for the stubbing policy.
 *
 * Used as: node --import ./tests/stub-css-loader.mjs --test tests/
 *
 * @module dsh-mm-resilience/tests/stub-css-loader
 */
import { register } from 'node:module'

register(new URL('./stub-css-hooks.mjs', import.meta.url))
