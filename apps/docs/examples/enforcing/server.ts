import { authorize, type CurrentUser, NotAuthorizedError } from '@blocks/policy'
import { type Post, PostPolicy } from '../quickstart/post-policy'

type Handler = (request: Request, user: CurrentUser) => Promise<Response>

/** The one place a denial becomes a 403. Every other error is left alone. */
export function withAuthorization(handler: Handler): Handler {
  return async (request, user) => {
    try {
      return await handler(request, user)
    } catch (error) {
      if (error instanceof NotAuthorizedError) {
        // error.policy and error.action name what was denied, and nothing else.
        return Response.json({ error: 'Forbidden' }, { status: 403 })
      }
      throw error
    }
  }
}

/** DELETE /posts/:id, with the posts it reads and writes. */
export function deletePostRoute(posts: Map<string, Post>): Handler {
  return withAuthorization(async (request, user) => {
    const id = new URL(request.url).pathname.split('/').pop() ?? ''
    const post = posts.get(id)
    if (!post) return new Response(null, { status: 404 })

    authorize(new PostPolicy(user, post), 'destroy')

    posts.delete(id)
    return new Response(null, { status: 204 })
  })
}
