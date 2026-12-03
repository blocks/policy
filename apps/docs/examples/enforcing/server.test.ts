import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import type { Post } from '../quickstart/post-policy'
import { deletePostRoute, ForbiddenError, withForbidden } from './server'

const admin = new CurrentUser({ id: 'u3', role: 'admin' })
const author = new CurrentUser({ id: 'u1', role: 'member' })
const request = (id: string) => new Request(`https://example.com/posts/${id}`, { method: 'DELETE' })

function posts() {
  return new Map<string, Post>([['p1', { id: 'p1', authorId: 'u1' }]])
}

test('a denied request is a 403 and changes nothing', async () => {
  const store = posts()
  const response = await deletePostRoute(store)(request('p1'), author)
  expect(response.status).toBe(403)
  expect(await response.json()).toEqual({ error: 'Forbidden' })
  expect(store.has('p1')).toBe(true)
})

test('an allowed request does the work', async () => {
  const store = posts()
  const response = await deletePostRoute(store)(request('p1'), admin)
  expect(response.status).toBe(204)
  expect(store.has('p1')).toBe(false)
})

test('a missing post is a 404 before any policy runs', async () => {
  expect((await deletePostRoute(posts())(request('p9'), author)).status).toBe(404)
})

test('a ForbiddenError thrown anywhere in a handler is a 403', async () => {
  const route = withForbidden(async () => {
    throw new ForbiddenError()
  })
  expect((await route(request('p1'), admin)).status).toBe(403)
})

test('other errors are not turned into a 403', async () => {
  const failure = new Error('database down')
  const route = withForbidden(async () => {
    throw failure
  })
  await expect(route(request('p1'), admin)).rejects.toBe(failure)
})
