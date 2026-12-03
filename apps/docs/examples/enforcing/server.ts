import type { CurrentUser } from '@blocks/policy'
import { type Post, PostPolicy } from '../quickstart/post-policy'

/** Your app's error for a denied request. The library has none, and this is all it takes. */
export class ForbiddenError extends Error {
  override name = 'ForbiddenError'
}

type Handler = (request: Request, user: CurrentUser) => Promise<Response>

/** The one place a ForbiddenError becomes a 403. Every other error is left alone. */
export function withForbidden(handler: Handler): Handler {
  return async (request, user) => {
    try {
      return await handler(request, user)
    } catch (error) {
      if (error instanceof ForbiddenError) {
        return Response.json({ error: 'Forbidden' }, { status: 403 })
      }
      throw error
    }
  }
}

/** DELETE /posts/:id, with the posts it reads and writes. */
export function deletePostRoute(posts: Map<string, Post>): Handler {
  return withForbidden(async (request, user) => {
    const id = new URL(request.url).pathname.split('/').pop() ?? ''
    const post = posts.get(id)
    if (!post) return new Response(null, { status: 404 })

    // Call the action, and stop when it returns false.
    if (!new PostPolicy(user, post).destroy()) throw new ForbiddenError()

    posts.delete(id)
    return new Response(null, { status: 204 })
  })
}
