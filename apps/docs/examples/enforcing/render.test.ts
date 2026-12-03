import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { postPermissions } from './render'

const post = { id: 'p1', authorId: 'u1' }

test('the page gets one boolean per button', () => {
  expect(postPermissions(new CurrentUser({ id: 'u1', role: 'member' }), post)).toEqual({ canEdit: true, canDelete: false })
  expect(postPermissions(new CurrentUser({ id: 'u3', role: 'admin' }), post)).toEqual({ canEdit: false, canDelete: true })
})

test('the booleans survive serialization to a client', () => {
  const permissions = postPermissions(new CurrentUser({ id: 'u1', role: 'member' }), post)
  expect(JSON.parse(JSON.stringify(permissions))).toEqual(permissions)
})
