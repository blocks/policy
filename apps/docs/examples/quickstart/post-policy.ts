import { CurrentUser, Policy } from '@blocks/policy'

export interface Post {
  id: string
  authorId: string
}

export class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId)
  }
  destroy() {
    return this.user.hasRole('admin')
  }
}

interface Session {
  userId: string
  role: string
}

/** Whether to render the Edit button: a boolean. */
export function showEditButton(session: Session, post: Post) {
  const user = new CurrentUser({ id: session.userId, role: session.role })
  return new PostPolicy(user, post).update()
}

/** Your app's own error for a denied request. The library has none. */
export class ForbiddenError extends Error {}

/** The server's check before deleting: throws ForbiddenError when denied. */
export function deletePost(session: Session, post: Post) {
  const user = new CurrentUser({ id: session.userId, role: session.role })
  if (!new PostPolicy(user, post).destroy()) throw new ForbiddenError()
  // ...delete the post
}
