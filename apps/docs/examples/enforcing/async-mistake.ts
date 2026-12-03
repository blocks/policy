import { type CurrentUser, Policy } from '@blocks/policy'

export interface Report {
  id: string
  teamId: string
}

export interface Teams {
  isMember(userId: string, teamId: string): Promise<boolean>
}

// The mistake: an action that waits for data.
export class AsyncReportPolicy extends Policy<{ report: Report; teams: Teams }> {
  async view() {
    return this.resource.teams.isMember(this.user.id, this.resource.report.teamId)
  }
}

export function showReport(policy: AsyncReportPolicy) {
  // view() returns a Promise, and a Promise is truthy, so this is always 'shown'.
  // @ts-expect-error TypeScript rejects a Promise used directly as a condition.
  if (policy.view()) return 'shown'
  return 'hidden'
}

export function reportIsVisible(policy: AsyncReportPolicy) {
  // TypeScript accepts this one, and it is just as wrong: always true.
  return Boolean(policy.view())
}

// The fix: resolve the facts first, then decide synchronously.
export class ReportPolicy extends Policy<{ memberOfTeam: boolean }> {
  view(): boolean {
    return this.resource.memberOfTeam
  }
}

export async function reportPolicyFor(user: CurrentUser, report: Report, teams: Teams) {
  const memberOfTeam = await teams.isMember(user.id, report.teamId)
  return new ReportPolicy(user, { memberOfTeam })
}
