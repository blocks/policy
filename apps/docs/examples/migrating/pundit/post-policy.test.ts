import { expect, test } from 'bun:test'
import { canDestroy, canEdit, PostPolicy } from './post-policy'

test('the answers in the example', () => {
  expect(canEdit).toBe(true)
  expect(canDestroy).toBe(false)
})

test('another user or record is a new policy', () => {
  const admin = { id: 2, isAdmin: true }
  expect(new PostPolicy(admin, { id: 11, userId: 1 }).destroy()).toBe(true)
  expect(new PostPolicy(admin, { id: 11, userId: 1 }).edit()).toBe(false)
  expect(new PostPolicy(admin, { id: 12, userId: 2 }).edit()).toBe(true)
})

test('an unknown action is a compile error, not false', () => {
  const policy = new PostPolicy({ id: 1, isAdmin: true }, { id: 11, userId: 1 })
  // @ts-expect-error Property 'fork' does not exist on type 'PostPolicy'.
  expect(() => policy.fork()).toThrow(TypeError)
})
