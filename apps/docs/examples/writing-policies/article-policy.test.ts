import { describe, expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { type Article, ArticlePolicy } from './article-policy'

const author = new CurrentUser({ id: 'u1', role: 'writer' })
const otherWriter = new CurrentUser({ id: 'u2', role: 'writer' })
const editor = new CurrentUser({ id: 'u3', role: 'editor' })

const draft: Article = { id: 'a1', authorId: 'u1', status: 'draft', archived: false }
const published: Article = { ...draft, status: 'published' }
const archived: Article = { ...draft, archived: true }

const cases = [
  // user, article, action, allowed
  [author, draft, 'view', true],
  [otherWriter, draft, 'view', false],
  [otherWriter, published, 'view', true],
  [author, draft, 'update', true],
  [otherWriter, draft, 'update', false],
  [editor, draft, 'update', true],
  [author, archived, 'update', false],
  [editor, archived, 'update', false],
  [author, draft, 'publish', false],
  [editor, draft, 'publish', true],
  [editor, published, 'publish', false],
  [editor, archived, 'publish', false],
  [author, draft, 'archive', false],
  [editor, draft, 'archive', true],
  [editor, archived, 'archive', false],
] as const

describe('ArticlePolicy', () => {
  for (const [user, article, action, allowed] of cases) {
    const name = `${user.role} ${user.id} ${allowed ? 'can' : 'cannot'} ${action} a ${article.archived ? 'archived' : article.status} article`
    test(name, () => {
      expect(new ArticlePolicy(user, article)[action]()).toBe(allowed)
    })
  }
})
