import { can, Policy } from '@blocks/policy'

interface User {
  id: number
  isAdmin: boolean
}

interface Post {
  id: number
  userId: number
}

export class PostPolicy extends Policy<Post, User> {
  edit() {
    return this.user.id === this.resource.userId
  }

  destroy() {
    return this.user.isAdmin
  }
}

const user = { id: 1, isAdmin: false }
const post = { id: 11, userId: 1 }
const postPolicy = new PostPolicy(user, post)

export const canEdit = can(postPolicy, 'edit') // true
export const canDestroy = can(postPolicy, 'destroy') // false
