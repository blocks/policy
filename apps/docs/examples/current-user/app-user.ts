import { CurrentUser, type CurrentUserData, Policy } from '@blocks/policy'

export type Role = 'viewer' | 'editor' | 'admin'
export type Flag = 'bulk-export'

export interface AppUserData extends CurrentUserData<Role, Flag> {
  teamId: string
}

export class AppUser extends CurrentUser<Role, Flag> {
  readonly teamId: string

  constructor(data: AppUserData) {
    super(data)
    this.teamId = data.teamId
  }
}

/** Every policy in the app extends this, so `this.user` is an AppUser. */
export abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}

export interface Project {
  id: string
  teamId: string
}

export class ProjectPolicy extends AppPolicy<Project> {
  view() {
    return this.user.teamId === this.resource.teamId
  }

  download() {
    if (!this.view()) return false
    return this.user.hasFlag('bulk-export') && this.user.hasRole('editor', 'admin')
  }
}
