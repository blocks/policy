import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { answers, currentUser, user } from './session-user'

test('the answers in the example are what CurrentUser says', () => {
  expect(answers).toEqual({
    isEditor: true,
    noRoles: false,
    ownsHers: true,
    ownsNobodys: false,
    bulkExport: true,
    newEditor: false,
    unknownFlag: false,
  })
})

test('the user keeps the session’s id, role and flags', () => {
  expect(user).toBeInstanceOf(CurrentUser)
  expect(user.id).toBe('u1')
  expect(user.role).toBe('editor')
  expect(user.flags).toEqual({ 'bulk-export': true, 'new-editor': false })
})

test('isOwner is false for undefined and the empty string too', () => {
  expect(user.isOwner(undefined)).toBe(false)
  expect(user.isOwner('')).toBe(false)
  expect(currentUser({ userId: '', role: 'editor', flags: {} }).isOwner('')).toBe(false)
})

test('without flags, every flag is off', () => {
  const plain = new CurrentUser({ id: 'u2', role: 'viewer' })
  expect(plain.flags).toEqual({})
  expect(plain.hasFlag('bulk-export')).toBe(false)
})
