# @blocks/policy

Authorization in plain classes. Write one class per resource and one method per action; every method returns a boolean. Ask a policy before you render a button, and ask it again on the server before you do the work.

The package has no dependencies and no side effects on import. It is plain ES2022 JavaScript that uses no Node, Bun or browser API, so any runtime that loads ES2022 modules can run it; its own tests run it in Node and Bun. It is under 1 kB minified and gzipped.

## Install

```sh
bun add @blocks/policy
```

Or with npm:

```sh
npm install @blocks/policy
```

The declarations need TypeScript 5.4 or newer.

## Quickstart

Write a policy for a resource. The base class stores the user and the resource; each method you add is an action.

```ts
import { CurrentUser, Policy } from '@blocks/policy'

interface Post {
  id: string
  authorId: string
}

class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId)
  }
  destroy() {
    return this.user.hasRole('admin')
  }
}
```

Build the current user from data you already have, such as the session, then ask by calling the action:

```ts
const user = new CurrentUser({ id: session.userId, role: session.role })
const policy = new PostPolicy(user, post)

if (policy.update()) {
  // render the edit button
}

if (!policy.destroy()) throw new ForbiddenError()  // your app's own error, turned into a 403 in one place
```

An action only returns a boolean; your code's `if` is what renders or refuses. The library has no error class of its own, so throw your app's.

Test a policy by constructing it. There is nothing to mock:

```ts
import { expect, test } from 'bun:test'

test('only the author can update a post', () => {
  const post = { id: 'p1', authorId: 'u1' }
  const author = new CurrentUser({ id: 'u1', role: 'member' })
  const stranger = new CurrentUser({ id: 'u2', role: 'member' })

  expect(new PostPolicy(author, post).update()).toBe(true)
  expect(new PostPolicy(stranger, post).update()).toBe(false)
})
```

## API

The package exports two classes (`Policy`, `CurrentUser`) and one type (`CurrentUserData`). Nothing else.

### `Policy<TResource, TUser = CurrentUser>`

```ts
abstract class Policy<TResource, TUser = CurrentUser> {
  protected readonly user: TUser
  protected readonly resource: TResource
  constructor(user: TUser, resource: TResource)
}
```

The base class for a policy. Extend it once per resource and add one method per action. The constructor takes the user first and the resource second and keeps both as `this.user` and `this.resource`. They are protected, so code outside the policy cannot reach them through it.

An action is a public method that returns a boolean, and you ask a policy by calling it: `policy.update()`. Decide from data the caller has already loaded and keep actions synchronous. An `async` action returns a Promise, which is always truthy; TypeScript rejects a Promise used directly as an `if` condition, but not every use of one, so resolve data first and then decide. Private helpers are fine; code outside the policy cannot call them.

The resource type comes first so the common case names only the resource: `Policy<Post>`. The user type defaults to `CurrentUser`. It is unconstrained, so an app whose actor is something else entirely, such as `{ user, organization, membership }`, passes its own type: `Policy<Workspace, Actor>`.

A policy that needs an app-specific user extends once and the rest of the app extends that:

```ts
abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}

class ProjectPolicy extends AppPolicy<Project> {
  edit() {
    return this.user.teamId === this.resource.teamId && this.user.hasRole('editor', 'admin')
  }
}
```

### `CurrentUser<TRole extends string = string, TFlag extends string = string>`

```ts
class CurrentUser<TRole extends string = string, TFlag extends string = string> {
  readonly id: string
  readonly role: TRole
  readonly flags: Readonly<Partial<Record<TFlag, boolean>>>
  constructor(data: CurrentUserData<NoInfer<TRole>, NoInfer<TFlag>>)
  hasRole(...roles: TRole[]): boolean
  isOwner(ownerId: string | null | undefined): boolean
  hasFlag(name: TFlag): boolean
}
```

Who is acting: an id, one role, and the feature flags already resolved for them. It is the default user type of `Policy`.

- `id` and `role` are copied from the data. `flags` is the object you passed, or an empty object when you passed none.
- `hasRole(...roles)` is true when the user's role is one of `roles`. With no arguments it is false.
- `isOwner(ownerId)` is true when `ownerId` is the user's id. It is false for `null`, `undefined` and the empty string, so a resource with no owner is never owned by anyone.
- `hasFlag(name)` is true only when the flag was resolved to exactly `true`. A missing flag, a missing `flags` object, and any other value are false. Only the flags object's own properties count, so a flag it inherits from a prototype is off.

With the default type parameters any role and flag name is accepted. The constructor does not infer the type parameters from its data (that is what `NoInfer` is for), so `new CurrentUser({ id, role: 'member' })` is a `CurrentUser<string, string>` whose `hasRole('admin')` still compiles. To have the names checked, give the type parameters, usually once in a subclass that also adds the fields your policies need:

```ts
import { CurrentUser, type CurrentUserData } from '@blocks/policy'

type Role = 'viewer' | 'editor' | 'admin'
type Flag = 'bulk-export'

class AppUser extends CurrentUser<Role, Flag> {
  readonly teamId: string
  constructor(data: CurrentUserData<Role, Flag> & { teamId: string }) {
    super(data)
    this.teamId = data.teamId
  }
}
```

Now `user.hasRole('edtior')` and `user.hasFlag('bulk-exports')` are compile errors. A subclass keeps `hasRole`, `isOwner` and `hasFlag`, and its instances are still accepted by policies declared with the default user.

### `CurrentUserData<TRole extends string = string, TFlag extends string = string>`

```ts
interface CurrentUserData<TRole extends string = string, TFlag extends string = string> {
  id: string
  role: TRole
  flags?: Readonly<Partial<Record<TFlag, boolean>>>
}
```

What `CurrentUser`'s constructor takes. `flags` holds the feature flags the caller already resolved; a flag that is missing is off.

## What is not here

Role and flag names belong to your app and come in as type parameters. Organizations, memberships and several roles per user extend `CurrentUser` or replace it with your own user type. Nothing names an action by string and there is no error class: call the action, and throw your app's own error when it returns false. There are no async actions (resolve first, then decide), no scopes or policy registry, no React components and no denial reasons: a boolean is the contract.

## Prior art

[Pundit](https://github.com/varvet/pundit) for Ruby, and [pundit.js](https://github.com/pundit-community/pundit.js).

## License

MIT
