import { expect, test } from 'bun:test'
import { can } from '@blocks/policy'
import { ArticlePolicy, User } from './several-roles'

const article = { authorId: 'u1', sponsored: false }
const sponsored = { authorId: 'u1', sponsored: true }

test('any one of the user’s roles can allow', () => {
  const writerAndEditor = new User({ id: 'u2', roles: ['writer', 'editor'] })
  expect(can(new ArticlePolicy(writerAndEditor, article), 'update')).toBe(true)
  expect(can(new ArticlePolicy(writerAndEditor, article), 'publish')).toBe(true)
  expect(can(new ArticlePolicy(new User({ id: 'u1', roles: ['writer'] }), article), 'update')).toBe(true)
  expect(can(new ArticlePolicy(new User({ id: 'u3', roles: ['writer'] }), article), 'update')).toBe(false)
})

test('some actions need every one of several roles', () => {
  expect(can(new ArticlePolicy(new User({ id: 'u2', roles: ['editor'] }), sponsored), 'publish')).toBe(false)
  expect(can(new ArticlePolicy(new User({ id: 'u2', roles: ['billing'] }), sponsored), 'publish')).toBe(false)
  expect(can(new ArticlePolicy(new User({ id: 'u2', roles: ['editor', 'billing'] }), sponsored), 'publish')).toBe(true)
})

test('no roles, no match', () => {
  const nobody = new User({ id: 'u4', roles: [] })
  expect(nobody.hasRole('admin')).toBe(false)
  expect(nobody.hasRole()).toBe(false)
  expect(nobody.hasEveryRole()).toBe(false)
  expect(nobody.isOwner(null)).toBe(false)
  expect(nobody.isOwner('')).toBe(false)
})
