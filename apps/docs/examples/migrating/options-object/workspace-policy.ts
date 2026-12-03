import { can } from '@blocks/policy'
import type { Membership, Organization, User } from './models'
import { OrganizationPolicy } from './organization-policy'

export interface Workspace {
  id: string
  organizationId: string
  name: string
}

export class WorkspacePolicy extends OrganizationPolicy<Workspace> {
  create() {
    return this.isAdmin() || (this.isMember() && !this.isViewer())
  }

  update() {
    return this.isAdmin() || (this.isMember() && !this.isViewer())
  }

  delete() {
    return this.isAdmin()
  }
}

// At the call site: the actor first, then the resource. `can` replaces the static helpers.
export function canDeleteWorkspace(user: User, organization: Organization, membership: Membership | null, workspace: Workspace) {
  return can(new WorkspacePolicy({ user, organization, membership }, workspace), 'delete')
}
