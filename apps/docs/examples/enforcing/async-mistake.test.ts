import { expect, test } from 'bun:test'
import { CurrentUser, Policy } from '@blocks/policy'
import { AsyncReportPolicy, reportIsVisible, reportPolicyFor, showReport, type Teams } from './async-mistake'

const report = { id: 'r1', teamId: 't1' }
const teams: Teams = { isMember: async (userId, teamId) => userId === 'u1' && teamId === 't1' }
const member = new CurrentUser({ id: 'u1', role: 'member' })
const stranger = new CurrentUser({ id: 'u2', role: 'member' })

test('an async action allows everyone when its result is used as a condition', async () => {
  const policy = new AsyncReportPolicy(stranger, { report, teams })
  expect(await policy.view()).toBe(false)
  expect(showReport(policy)).toBe('shown')
  expect(reportIsVisible(policy)).toBe(true)
})

test('resolving first gives a synchronous action that decides', async () => {
  expect((await reportPolicyFor(member, report, teams)).view()).toBe(true)
  expect((await reportPolicyFor(stranger, report, teams)).view()).toBe(false)
})

test('a declared boolean return type refuses async', () => {
  class Guarded extends Policy<null> {
    // @ts-expect-error The return type of an async method must be a Promise, so `: boolean` does not compile.
    async view(): boolean {
      return true
    }
  }
  expect(new Guarded(member, null)).toBeInstanceOf(Policy)
})
