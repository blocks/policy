import { CurrentUser, type CurrentUserData, Policy } from '@blocks/policy'

export type MembershipRole = 'owner' | 'admin' | 'member' | 'viewer'

/**
 * The user as a member of the organization the request is for. `role` is
 * their role in that organization. Someone with no membership is not a
 * Member: turn them away before any policy runs.
 */
export class Member extends CurrentUser<MembershipRole> {
  readonly organizationId: string

  constructor(data: CurrentUserData<MembershipRole> & { organizationId: string }) {
    super(data)
    this.organizationId = data.organizationId
  }
}

/** For every resource that belongs to an organization. */
export abstract class OrganizationPolicy<TResource extends { organizationId: string }> extends Policy<TResource, Member> {
  protected inOrganization() {
    return this.resource.organizationId === this.user.organizationId
  }

  protected isAdmin() {
    return this.inOrganization() && this.user.hasRole('owner', 'admin')
  }

  protected canWrite() {
    return this.inOrganization() && this.user.hasRole('owner', 'admin', 'member')
  }
}

export interface Invoice {
  id: string
  organizationId: string
  createdBy: string
  paid: boolean
}

export class InvoicePolicy extends OrganizationPolicy<Invoice> {
  view() {
    return this.inOrganization()
  }

  update() {
    if (this.resource.paid) return false
    return this.isAdmin() || (this.canWrite() && this.user.isOwner(this.resource.createdBy))
  }

  refund() {
    if (!this.resource.paid) return false
    return this.isAdmin()
  }
}
