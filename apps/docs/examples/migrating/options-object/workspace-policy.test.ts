import { expect, test } from 'bun:test'
import type { Membership } from './models'
import { canDeleteWorkspace, WorkspacePolicy } from './workspace-policy'

const user = { id: 'u1', email: 'u1@example.com' }
const organization = { id: 'o1', name: 'Example' }
const workspace = { id: 'w1', organizationId: 'o1', name: 'Docs' }
const membership = (role: Membership['role']): Membership => ({ userId: 'u1', organizationId: 'o1', role })

test('the actions decide as before', () => {
  const policy = (m: Membership | null) => new WorkspacePolicy({ user, organization, membership: m }, workspace)
  expect(policy(membership('admin')).delete()).toBe(true)
  expect(policy(membership('member')).delete()).toBe(false)
  expect(policy(membership('member')).create()).toBe(true)
  expect(policy(membership('member')).update()).toBe(true)
  expect(policy(membership('viewer')).update()).toBe(false)
  expect(policy(null).create()).toBe(false)
})

test('a call site constructs the policy and calls the action, in place of the static helpers', () => {
  expect(canDeleteWorkspace(user, organization, membership('admin'), workspace)).toBe(true)
  expect(canDeleteWorkspace(user, organization, null, workspace)).toBe(false)
})
