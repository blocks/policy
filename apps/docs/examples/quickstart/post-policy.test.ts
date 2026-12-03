import { expect, test } from 'bun:test'
import { NotAuthorizedError } from '@blocks/policy'
import { deletePost, showEditButton } from './post-policy'

const post = { id: 'p1', authorId: 'u1' }
const author = { userId: 'u1', role: 'member' }
const stranger = { userId: 'u2', role: 'member' }
const admin = { userId: 'u3', role: 'admin' }

test('only the author sees the Edit button', () => {
  expect(showEditButton(author, post)).toBe(true)
  expect(showEditButton(stranger, post)).toBe(false)
  expect(showEditButton(admin, post)).toBe(false)
})

test('only an admin may delete a post', () => {
  expect(() => deletePost(admin, post)).not.toThrow()
  expect(() => deletePost(author, post)).toThrow(NotAuthorizedError)
  expect(() => deletePost(stranger, post)).toThrow('PostPolicy does not allow destroy')
})
