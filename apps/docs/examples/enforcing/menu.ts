import { type ActionOf, type CurrentUser, can } from '@blocks/policy'
import { type Post, PostPolicy } from '../quickstart/post-policy'

type PostAction = ActionOf<PostPolicy> // 'update' | 'destroy'

const menu: { label: string; action: PostAction }[] = [
  { label: 'Edit', action: 'update' },
  { label: 'Delete', action: 'destroy' },
]

/** The menu items this user may use. The action names come from data, so ask through `can`. */
export function visibleMenu(user: CurrentUser, post: Post) {
  const policy = new PostPolicy(user, post)
  return menu.filter((item) => can(policy, item.action)).map((item) => item.label)
}

/**
 * An action named by a string from outside TypeScript, such as a form field.
 * `can` allows only a method that returns exactly true, so a name like
 * 'toString' or 'constructor' is a denial, not a crash or a truthy string.
 */
export function allowsRequested(user: CurrentUser, post: Post, requested: string) {
  return can(new PostPolicy(user, post), requested as PostAction)
}
