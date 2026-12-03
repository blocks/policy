import { CurrentUser } from '@blocks/policy'

/** What your session or auth provider already knows about the request. */
export interface Session {
  userId: string
  role: string
  /** Feature flags, resolved for this user before any policy runs. */
  flags: Record<string, boolean>
}

export function currentUser(session: Session) {
  return new CurrentUser({ id: session.userId, role: session.role, flags: session.flags })
}

export const user = currentUser({ userId: 'u1', role: 'editor', flags: { 'bulk-export': true, 'new-editor': false } })

export const answers = {
  isEditor: user.hasRole('editor', 'admin'), // true: the role is one of these
  noRoles: user.hasRole(), // false: no roles, no match
  ownsHers: user.isOwner('u1'), // true
  ownsNobodys: user.isOwner(null), // false: a resource with no owner is nobody's
  bulkExport: user.hasFlag('bulk-export'), // true
  newEditor: user.hasFlag('new-editor'), // false: resolved to false
  unknownFlag: user.hasFlag('dark-mode'), // false: a missing flag is off
}
