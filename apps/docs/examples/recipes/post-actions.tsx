import type { PostPolicy } from '../quickstart/post-policy'
import { Can } from './can'

export function PostActions({ policy }: { policy: PostPolicy }) {
  return (
    <div>
      <Can policy={policy} action="update">
        <a href="edit">Edit</a>
      </Can>
      <Can policy={policy} action="destroy" fallback={<span>Only an admin can delete a post.</span>}>
        <button type="submit">Delete</button>
      </Can>
    </div>
  )
}
