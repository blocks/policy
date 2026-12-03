import { expect, test } from 'bun:test'
import { type Actor, WorkspacePolicy } from './own-actor'

const workspace = { id: 'w1', organizationId: 'o1' }
const actor = (role: 'owner' | 'member' | null, organizationId = 'o1'): Actor => ({
  user: { id: 'u1', email: 'u1@example.com' },
  organization: { id: organizationId },
  membership: role === null ? null : { role },
})

test('the policy decides from the app’s own actor', () => {
  expect(new WorkspacePolicy(actor('owner'), workspace).view()).toBe(true)
  expect(new WorkspacePolicy(actor('owner'), workspace).rename()).toBe(true)
  expect(new WorkspacePolicy(actor('member'), workspace).view()).toBe(true)
  expect(new WorkspacePolicy(actor('member'), workspace).rename()).toBe(false)
  expect(new WorkspacePolicy(actor(null), workspace).view()).toBe(false)
  expect(new WorkspacePolicy(actor('owner', 'o2'), workspace).view()).toBe(false)
  expect(new WorkspacePolicy(actor('owner', 'o2'), workspace).rename()).toBe(false)
})
