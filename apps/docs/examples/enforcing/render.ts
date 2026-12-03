import type { CurrentUser } from '@blocks/policy'
import { type Post, PostPolicy } from '../quickstart/post-policy'

/**
 * What the page needs to know to show its buttons: booleans, which any
 * template, component or client can take.
 */
export function postPermissions(user: CurrentUser, post: Post) {
  const policy = new PostPolicy(user, post)
  return {
    canEdit: policy.update(),
    canDelete: policy.destroy(),
  }
}
