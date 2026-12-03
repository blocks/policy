import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { renderToStaticMarkup } from 'react-dom/server'
import { PostPolicy } from '../quickstart/post-policy'
import { Can } from './can'
import { PostActions } from './post-actions'

const post = { id: 'p1', authorId: 'u1' }
const author = new CurrentUser({ id: 'u1', role: 'member' })
const admin = new CurrentUser({ id: 'u3', role: 'admin' })

test('Can renders its children only when the policy allows', () => {
  expect(renderToStaticMarkup(<PostActions policy={new PostPolicy(author, post)} />)).toBe(
    '<div><a href="edit">Edit</a><span>Only an admin can delete a post.</span></div>',
  )
  expect(renderToStaticMarkup(<PostActions policy={new PostPolicy(admin, post)} />)).toBe(
    '<div><button type="submit">Delete</button></div>',
  )
})

test('without a fallback, a denial renders nothing', () => {
  const policy = new PostPolicy(admin, post)
  expect(renderToStaticMarkup(<Can policy={policy} action="update">Edit</Can>)).toBe('')
})

test('the action is checked against the policy', () => {
  const policy = new PostPolicy(author, post)
  // @ts-expect-error 'edit' is not an action of PostPolicy
  const misspelled = <Can policy={policy} action="edit">Edit</Can>
  expect(renderToStaticMarkup(misspelled)).toBe('')
})
