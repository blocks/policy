import { expect, test } from 'bun:test'
import { CurrentUser, NotAuthorizedError } from '@blocks/policy'
import { deletePost, PostPolicy, showEditButton } from './post-policy'

const post = { id: 'p1', authorId: 'u1' }
const author = new CurrentUser({ id: 'u1', role: 'member' })
const stranger = new CurrentUser({ id: 'u2', role: 'member' })
const admin = new CurrentUser({ id: 'u3', role: 'admin' })

test('only the author can update a post', () => {
  expect(new PostPolicy(author, post).update()).toBe(true)
  expect(new PostPolicy(stranger, post).update()).toBe(false)
  expect(new PostPolicy(admin, post).update()).toBe(false)
})

test('only an admin can destroy a post', () => {
  expect(new PostPolicy(admin, post).destroy()).toBe(true)
  expect(new PostPolicy(author, post).destroy()).toBe(false)
})

test('the Edit button follows update', () => {
  expect(showEditButton({ userId: 'u1', role: 'member' }, post)).toBe(true)
  expect(showEditButton({ userId: 'u2', role: 'member' }, post)).toBe(false)
})

test('deleting a post throws NotAuthorizedError unless the user is an admin', () => {
  expect(() => deletePost({ userId: 'u3', role: 'admin' }, post)).not.toThrow()
  expect(() => deletePost({ userId: 'u1', role: 'member' }, post)).toThrow(NotAuthorizedError)
  expect(() => deletePost({ userId: 'u1', role: 'member' }, post)).toThrow('PostPolicy does not allow destroy')
})
