import { CurrentUser, Policy, authorize } from '@blocks/policy'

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

/** The server's check before deleting: throws NotAuthorizedError when denied. */
export function deletePost(session: Session, post: Post) {
  const user = new CurrentUser({ id: session.userId, role: session.role })
  authorize(new PostPolicy(user, post), 'destroy')
  // ...delete the post
}
