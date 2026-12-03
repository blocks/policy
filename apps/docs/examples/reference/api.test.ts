// Claims on the API page that the package's own tests do not pin exactly.
import { expect, test } from 'bun:test'
import { CurrentUser, type CurrentUserData, Policy } from '@blocks/policy'
import { PostPolicy } from '../quickstart/post-policy'

const user = new CurrentUser({ id: 'u1', role: 'member' })
const post = { id: 'p1', authorId: 'u1' }

test('every public method on a policy is one you wrote', () => {
  expect(Object.getOwnPropertyNames(Policy.prototype)).toEqual(['constructor'])
  expect(Object.getOwnPropertyNames(PostPolicy.prototype).sort()).toEqual(['constructor', 'destroy', 'update'])
})

test('the user and the resource are not readable from outside the policy', () => {
  const policy = new PostPolicy(user, post)
  // @ts-expect-error user is protected
  policy.user
  // @ts-expect-error resource is protected
  policy.resource
  expect(policy.update()).toBe(true)
})

test('an instance of a CurrentUser subclass is accepted where the default user is declared', () => {
  class TeamUser extends CurrentUser<'member' | 'admin'> {
    readonly teamId: string
    constructor(data: CurrentUserData<'member' | 'admin'> & { teamId: string }) {
      super(data)
      this.teamId = data.teamId
    }
  }
  const teamUser = new TeamUser({ id: 'u1', role: 'member', teamId: 't1' })
  expect(new PostPolicy(teamUser, post).update()).toBe(true)
  expect(new PostPolicy(teamUser, post).destroy()).toBe(false)
})
