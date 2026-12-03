import { Policy } from '@blocks/policy'

export type Role = 'writer' | 'editor' | 'billing' | 'admin'

/** A user who can hold several roles at once. It replaces CurrentUser as the policies' user. */
export class User {
  readonly id: string
  readonly roles: ReadonlySet<Role>

  constructor(data: { id: string; roles: readonly Role[] }) {
    this.id = data.id
    this.roles = new Set(data.roles)
  }

  /** Whether the user holds any of these roles. False with none. */
  hasRole(...roles: Role[]) {
    return roles.some((role) => this.roles.has(role))
  }

  /** Whether the user holds every one of these roles. False with none. */
  hasEveryRole(...roles: Role[]) {
    return roles.length > 0 && roles.every((role) => this.roles.has(role))
  }

  /** Whether the user's id is this owner's. Never true for a missing owner. */
  isOwner(ownerId: string | null | undefined) {
    return !!ownerId && ownerId === this.id
  }
}

export abstract class AppPolicy<TResource> extends Policy<TResource, User> {}

export interface Article {
  authorId: string
  sponsored: boolean
}

export class ArticlePolicy extends AppPolicy<Article> {
  update() {
    return this.user.isOwner(this.resource.authorId) || this.user.hasRole('editor', 'admin')
  }

  publish() {
    if (this.resource.sponsored) return this.user.hasEveryRole('editor', 'billing')
    return this.user.hasRole('editor', 'admin')
  }
}
