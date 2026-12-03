import { type CurrentUser, Policy } from '@blocks/policy'

/**
 * What the server found out about one user and one file export. Every field
 * comes from the database, never from the request.
 */
export interface DownloadFacts {
  /** The user started the export. */
  startedExport: boolean
  /** The export belongs to a team. One that does not is a system export. */
  belongsToTeam: boolean
  /** The user administers the team the export belongs to. */
  administersTeam: boolean
  /** The user works in support. */
  supportStaff: boolean
}

export class DownloadPolicy extends Policy<DownloadFacts> {
  /**
   * The user who started the export, an administrator of its team, and
   * support. A system export is support's alone unless the user started it.
   */
  download() {
    const { startedExport, belongsToTeam, administersTeam, supportStaff } = this.resource
    return startedExport || supportStaff || (belongsToTeam && administersTeam)
  }
}

/** The lookups the server already has. */
export interface Lookups {
  isTeamAdmin(userId: string, teamId: string): Promise<boolean>
  isSupportStaff(userId: string): Promise<boolean>
}

export interface FileExport {
  id: string
  startedBy: string
  teamId: string | null
}

/** Resolve the facts first, then build the policy, which decides synchronously. */
export async function downloadPolicyFor(user: CurrentUser, file: FileExport, lookups: Lookups) {
  const { teamId } = file
  const [administersTeam, supportStaff] = await Promise.all([
    teamId === null ? false : lookups.isTeamAdmin(user.id, teamId),
    lookups.isSupportStaff(user.id),
  ])
  return new DownloadPolicy(user, {
    startedExport: user.isOwner(file.startedBy),
    belongsToTeam: teamId !== null,
    administersTeam,
    supportStaff,
  })
}
