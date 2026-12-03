import { expect, test } from 'bun:test'
import { CurrentUser } from '@blocks/policy'
import { renderToStaticMarkup } from 'react-dom/server'
import { postPermissions } from '../enforcing/render'
import { PostPolicy } from '../quickstart/post-policy'
import { PostActions, PostActionsFromProps } from './post-actions'

const post = { id: 'p1', authorId: 'u1' }
const author = new CurrentUser({ id: 'u1', role: 'member' })
const admin = new CurrentUser({ id: 'u3', role: 'admin' })
const stranger = new CurrentUser({ id: 'u2', role: 'member' })

test('each control renders only when its action returns true', () => {
  expect(renderToStaticMarkup(<PostActions policy={new PostPolicy(author, post)} />)).toBe(
    '<div><a href="edit">Edit</a><span>Only an admin can delete a post.</span></div>',
  )
  expect(renderToStaticMarkup(<PostActions policy={new PostPolicy(admin, post)} />)).toBe(
    '<div><button type="submit">Delete</button></div>',
  )
})

test('false renders nothing', () => {
  expect(renderToStaticMarkup(<PostActionsFromProps canEdit={false} canDelete={false} />)).toBe('<div></div>')
})

test('booleans computed where the policy is built render the same controls', () => {
  const { canEdit, canDelete } = postPermissions(author, post)
  expect(renderToStaticMarkup(<PostActionsFromProps canEdit={canEdit} canDelete={canDelete} />)).toBe(
    '<div><a href="edit">Edit</a></div>',
  )
  const forStranger = postPermissions(stranger, post)
  expect(renderToStaticMarkup(<PostActionsFromProps {...forStranger} />)).toBe('<div></div>')
})
