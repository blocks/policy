import { Policy } from '@blocks/policy'
import type { Membership, Organization, User } from './models'

/** Who is acting: what the old options object carried, minus the resource. */
export interface Actor {
  user: User
  organization: Organization
  membership: Membership | null
}

/** The helpers the old base class had, now in the app. Protected, so code outside the policy cannot call them. */
export abstract class OrganizationPolicy<TResource> extends Policy<TResource, Actor> {
  protected get membership() {
    return this.user.membership
  }

  protected isAdmin() {
    return this.membership?.role === 'admin'
  }

  protected isMember() {
    return this.membership !== null
  }

  protected isViewer() {
    return this.membership?.role === 'viewer'
  }
}
