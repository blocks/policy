import { type CurrentUser, can, Policy } from '@blocks/policy'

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
  // Always true, even for a stranger: a Promise is truthy.
  const visible = Boolean(policy.view())

  // @ts-expect-error `can` refuses an async action, and returns false if called anyway
  const allowed = can(policy, 'view')

  return { visible, allowed }
}

// The fix: resolve the facts first, then decide.
export class ReportPolicy extends Policy<{ memberOfTeam: boolean }> {
  view() {
    return this.resource.memberOfTeam
  }
}

export async function reportPolicyFor(user: CurrentUser, report: Report, teams: Teams) {
  const memberOfTeam = await teams.isMember(user.id, report.teamId)
  return new ReportPolicy(user, { memberOfTeam })
}
