import { expect, test } from 'bun:test'
import { CurrentUser, can } from '@blocks/policy'
import { DownloadPolicy, downloadPolicyFor, type FileExport, type Lookups } from './download-policy'

const user = new CurrentUser({ id: 'u1', role: 'member' })
const none = { startedExport: false, belongsToTeam: false, administersTeam: false, supportStaff: false }

test('the facts decide, with no lookups in the policy', () => {
  expect(new DownloadPolicy(user, none).download()).toBe(false)
  expect(new DownloadPolicy(user, { ...none, startedExport: true }).download()).toBe(true)
  expect(new DownloadPolicy(user, { ...none, supportStaff: true }).download()).toBe(true)
  expect(new DownloadPolicy(user, { ...none, belongsToTeam: true, administersTeam: true }).download()).toBe(true)
  // A system export has no team, so administering one is not enough.
  expect(new DownloadPolicy(user, { ...none, administersTeam: true }).download()).toBe(false)
})

function lookups(admins: Record<string, string[]>, support: string[]): Lookups & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    async isTeamAdmin(userId, teamId) {
      calls.push(`isTeamAdmin ${userId} ${teamId}`)
      return admins[teamId]?.includes(userId) ?? false
    },
    async isSupportStaff(userId) {
      calls.push(`isSupportStaff ${userId}`)
      return support.includes(userId)
    },
  }
}

test('downloadPolicyFor resolves the facts, then the policy decides', async () => {
  const teamExport: FileExport = { id: 'e1', startedBy: 'u9', teamId: 't1' }
  const systemExport: FileExport = { id: 'e2', startedBy: 'u9', teamId: null }

  const admin = lookups({ t1: ['u1'] }, [])
  expect(can(await downloadPolicyFor(user, teamExport, admin), 'download')).toBe(true)
  expect(can(await downloadPolicyFor(user, systemExport, admin), 'download')).toBe(false)
  // No team, no team lookup.
  expect(admin.calls).toEqual(['isTeamAdmin u1 t1', 'isSupportStaff u1', 'isSupportStaff u1'])

  expect(can(await downloadPolicyFor(user, systemExport, lookups({}, ['u1'])), 'download')).toBe(true)
  const started: FileExport = { ...systemExport, startedBy: 'u1' }
  expect(can(await downloadPolicyFor(user, started, lookups({}, [])), 'download')).toBe(true)
})
