import { expect, test } from 'bun:test'
import { can } from '@blocks/policy'
import type { Membership } from './models'
import { canDeleteWorkspace, WorkspacePolicy } from './workspace-policy'

const user = { id: 'u1', email: 'u1@example.com' }
const organization = { id: 'o1', name: 'Example' }
const workspace = { id: 'w1', organizationId: 'o1', name: 'Docs' }
const membership = (role: Membership['role']): Membership => ({ userId: 'u1', organizationId: 'o1', role })

test('the actions decide as before', () => {
  const policy = (m: Membership | null) => new WorkspacePolicy({ user, organization, membership: m }, workspace)
  expect(can(policy(membership('admin')), 'delete')).toBe(true)
  expect(can(policy(membership('member')), 'delete')).toBe(false)
  expect(can(policy(membership('member')), 'create')).toBe(true)
  expect(can(policy(membership('member')), 'update')).toBe(true)
  expect(can(policy(membership('viewer')), 'update')).toBe(false)
  expect(can(policy(null), 'create')).toBe(false)
})

test('can replaces the static helpers', () => {
  expect(canDeleteWorkspace(user, organization, membership('admin'), workspace)).toBe(true)
  expect(canDeleteWorkspace(user, organization, null, workspace)).toBe(false)
})
