export interface CurrentUserData<TRole extends string = string, TFlag extends string = string> {
  id: string
  role: TRole
  /** Feature flags the caller already resolved. Missing means off. */
  flags?: Readonly<Partial<Record<TFlag, boolean>>>
}

/** Who is acting: an id, one role, and the flags resolved for them. Extend it to add fields. */
export class CurrentUser<TRole extends string = string, TFlag extends string = string> {
  readonly id: string
  readonly role: TRole
  readonly flags: Readonly<Partial<Record<TFlag, boolean>>>

  constructor(data: CurrentUserData<NoInfer<TRole>, NoInfer<TFlag>>) {
    this.id = data.id
    this.role = data.role
    this.flags = data.flags ?? ({} as Readonly<Partial<Record<TFlag, boolean>>>)
  }

  /** Whether the user's role is one of these. */
  hasRole(...roles: TRole[]): boolean {
    return roles.includes(this.role)
  }

  /** Whether the user's id is this owner's. Never true for null, undefined or the empty string. */
  isOwner(ownerId: string | null | undefined): boolean {
    return !!ownerId && ownerId === this.id
  }

  /** Whether the flag was resolved to exactly `true`. Only the flags object's own properties count. */
  hasFlag(name: TFlag): boolean {
    return Object.hasOwn(this.flags, name) && this.flags[name] === true
  }
}

/** One class per resource, one method per action, every method returns a boolean. */
export abstract class Policy<TResource, TUser = CurrentUser> {
  protected readonly user: TUser
  protected readonly resource: TResource

  constructor(user: TUser, resource: TResource) {
    this.user = user
    this.resource = resource
  }
}
