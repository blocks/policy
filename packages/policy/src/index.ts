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

/** A policy's action names: its public methods that take nothing and return a boolean. */
export type ActionOf<TPolicy> = {
  [K in keyof TPolicy]: TPolicy[K] extends () => boolean ? K : never
}[keyof TPolicy] &
  string

/** Whether the policy allows the action. Only a method that returns exactly `true` allows. */
export function can<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): boolean {
  // Only a string names an action, and never a name every object inherits
  // (constructor, toString, __proto__, ...). Checking the type first also
  // means the key is the same string when it is checked and when it is read.
  if (typeof action !== 'string' || action in Object.prototype) return false
  const method: unknown = (policy as Record<string, unknown>)[action]
  return typeof method === 'function' && method.call(policy) === true
}

/** Throws NotAuthorizedError unless `can(policy, action)`. */
export function authorize<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): void {
  if (!can(policy, action)) {
    throw new NotAuthorizedError(policy.constructor?.name || 'Object', String(action))
  }
}

export class NotAuthorizedError extends Error {
  override readonly name: 'NotAuthorizedError' = 'NotAuthorizedError'
  /** The policy's class name. */
  readonly policy: string
  readonly action: string

  constructor(policy: string, action: string) {
    super(`${policy} does not allow ${action}`)
    this.policy = policy
    this.action = action
  }
}
