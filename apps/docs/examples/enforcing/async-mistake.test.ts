import { expect, test } from 'bun:test'
import { CurrentUser, can } from '@blocks/policy'
import { AsyncReportPolicy, reportPolicyFor, showReport, type Teams } from './async-mistake'

const report = { id: 'r1', teamId: 't1' }
const teams: Teams = { isMember: async (userId, teamId) => userId === 'u1' && teamId === 't1' }
const member = new CurrentUser({ id: 'u1', role: 'member' })
const stranger = new CurrentUser({ id: 'u2', role: 'member' })

test('a bare call to an async action is truthy for everyone, and can refuses it', async () => {
  const policy = new AsyncReportPolicy(stranger, { report, teams })
  expect(await policy.view()).toBe(false)
  expect(showReport(policy)).toEqual({ visible: true, allowed: false })
  // TypeScript flags a Promise used directly as a condition, but the value is still truthy.
  // @ts-expect-error This condition will always return true
  expect(policy.view() ? 'shown' : 'hidden').toBe('shown')
  // can refuses it even when it would resolve to true.
  expect(showReport(new AsyncReportPolicy(member, { report, teams })).allowed).toBe(false)
})

test('resolving first gives a synchronous policy that can decides', async () => {
  expect(can(await reportPolicyFor(member, report, teams), 'view')).toBe(true)
  expect(can(await reportPolicyFor(stranger, report, teams), 'view')).toBe(false)
})
