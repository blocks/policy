import { Policy } from '@blocks/policy'

/** Who is acting, as this app models it: not a CurrentUser at all. */
export interface Actor {
  user: { id: string; email: string }
  organization: { id: string }
  membership: { role: 'owner' | 'member' } | null
}

export interface Workspace {
  id: string
  organizationId: string
}

export class WorkspacePolicy extends Policy<Workspace, Actor> {
  view() {
    return this.inOrganization() && this.user.membership !== null
  }

  rename() {
    return this.inOrganization() && this.user.membership?.role === 'owner'
  }

  private inOrganization() {
    return this.user.organization.id === this.resource.organizationId
  }
}
