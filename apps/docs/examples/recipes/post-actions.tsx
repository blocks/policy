import type { PostPolicy } from '../quickstart/post-policy'

export function PostActions({ policy }: { policy: PostPolicy }) {
  return (
    <div>
      {policy.update() && <a href="edit">Edit</a>}
      {policy.destroy() ? <button type="submit">Delete</button> : <span>Only an admin can delete a post.</span>}
    </div>
  )
}

/** The booleans a Client Component can take as props, computed where the policy is built. */
export function PostActionsFromProps({ canEdit, canDelete }: { canEdit: boolean; canDelete: boolean }) {
  return (
    <div>
      {canEdit && <a href="edit">Edit</a>}
      {canDelete && <button type="submit">Delete</button>}
    </div>
  )
}
