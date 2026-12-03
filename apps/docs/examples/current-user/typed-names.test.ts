import { expect, test } from 'bun:test'
import { anyName, isEditor, user } from './typed-names'

// The docs' typecheck proves the compile errors: each expected error in the
// example fails it if the line below compiles. At runtime the names are only strings.
test('typed names change nothing at runtime', () => {
  expect(isEditor).toBe(true)
  expect(user.hasRole('viewer')).toBe(false)
  expect(user.hasFlag('bulk-export')).toBe(true)
  expect(user.hasFlag('new-editor')).toBe(false)
  expect(anyName).toBe(false)
})
