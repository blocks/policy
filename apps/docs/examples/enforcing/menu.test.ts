import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { PostPolicy } from '../quickstart/post-policy'
import { allowsRequested, visibleMenu } from './menu'

const post = { id: 'p1', authorId: 'u1' }
const author = new CurrentUser({ id: 'u1', role: 'member' })
const admin = new CurrentUser({ id: 'u3', role: 'admin' })

test('the menu shows the actions the policy allows', () => {
  expect(visibleMenu(author, post)).toEqual(['Edit'])
  expect(visibleMenu(admin, post)).toEqual(['Delete'])
  expect(visibleMenu(new CurrentUser({ id: 'u2', role: 'member' }), post)).toEqual([])
})

test('a requested name is allowed only when it is an action that returns true', () => {
  expect(allowsRequested(author, post, 'update')).toBe(true)
  expect(allowsRequested(author, post, 'destroy')).toBe(false)
  for (const name of ['toString', 'valueOf', 'constructor', '__proto__', 'hasOwnProperty', 'missing', '']) {
    expect(allowsRequested(admin, post, name)).toBe(false)
  }
})

test('a bare dynamic call would get those names wrong', () => {
  const policy = new PostPolicy(author, post) as unknown as Record<string, () => unknown>
  // toString returns a string, which is truthy.
  expect(Boolean(policy.toString?.())).toBe(true)
  // A class constructor throws when called without new.
  expect(() => policy.constructor?.()).toThrow()
})
