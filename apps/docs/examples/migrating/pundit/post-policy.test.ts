import { expect, test } from 'bun:test'
import { can } from '@blocks/policy'
import { canDestroy, canEdit, PostPolicy } from './post-policy'

test('the answers in the example', () => {
  expect(canEdit).toBe(true)
  expect(canDestroy).toBe(false)
})

test('another user or record is a new policy', () => {
  const admin = { id: 2, isAdmin: true }
  expect(can(new PostPolicy(admin, { id: 11, userId: 1 }), 'destroy')).toBe(true)
  expect(can(new PostPolicy(admin, { id: 11, userId: 1 }), 'edit')).toBe(false)
  expect(can(new PostPolicy(admin, { id: 12, userId: 2 }), 'edit')).toBe(true)
})

test('an unknown action is false, as before', () => {
  expect(can(new PostPolicy({ id: 1, isAdmin: true }, { id: 11, userId: 1 }), 'fork' as never)).toBe(false)
})
