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
import { CurrentUser, Policy, authorize } from '@blocks/policy'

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

Build the current user from data you already have, such as the session, then ask:

```ts
const user = new CurrentUser({ id: session.userId, role: session.role })
const policy = new PostPolicy(user, post)

policy.update()               // boolean, for rendering
authorize(policy, 'destroy')  // throws NotAuthorizedError, for the server
```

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

The package exports three classes (`Policy`, `CurrentUser`, `NotAuthorizedError`), two functions (`can`, `authorize`) and two types (`ActionOf`, `CurrentUserData`). Nothing else.

### `Policy<TResource, TUser = CurrentUser>`

```ts
abstract class Policy<TResource, TUser = CurrentUser> {
  protected readonly user: TUser
  protected readonly resource: TResource
  constructor(user: TUser, resource: TResource)
}
```

The base class for a policy. Extend it once per resource and add one method per action. The constructor takes the user first and the resource second and keeps both as `this.user` and `this.resource`. They are protected, so code outside the policy cannot reach them through it.

An action is a public method that takes no arguments and returns a boolean. Decide from data the caller has already loaded; an action is synchronous on purpose. Private helpers and methods that take arguments are fine, but they are not actions, so `can` and `authorize` will not accept their names.

The resource type comes first so the common case names only the resource: `Policy<Post>`. The user type defaults to `CurrentUser`. It is unconstrained, so an app whose actor is something else entirely, such as `{ user, organization, membership }`, passes its own type: `Policy<Workspace, Actor>`.

A policy that needs an app-specific user extends once and the rest of the app extends that:

```ts
abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}

class LessonPolicy extends AppPolicy<Lesson> {
  edit() {
    return this.user.schoolId === this.resource.schoolId && this.user.hasRole('teacher')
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

type Role = 'teacher' | 'school_admin'
type Flag = 'unified-import-alpha'

class AppUser extends CurrentUser<Role, Flag> {
  readonly schoolId: string
  constructor(data: CurrentUserData<Role, Flag> & { schoolId: string }) {
    super(data)
    this.schoolId = data.schoolId
  }
}
```

Now `user.hasRole('techer')` and `user.hasFlag('unified-import-beta')` are compile errors. A subclass keeps `hasRole`, `isOwner` and `hasFlag`, and its instances are still accepted by policies declared with the default user.

### `CurrentUserData<TRole extends string = string, TFlag extends string = string>`

```ts
interface CurrentUserData<TRole extends string = string, TFlag extends string = string> {
  id: string
  role: TRole
  flags?: Readonly<Partial<Record<TFlag, boolean>>>
}
```

What `CurrentUser`'s constructor takes. `flags` holds the feature flags the caller already resolved; a flag that is missing is off.

### `can(policy, action)`

```ts
function can<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): boolean
```

Whether the policy allows the action. It denies by default: it returns `true` only when `policy[action]` is a function and calling it on the policy returns exactly `true`. Everything else is `false`, including:

- a name the policy does not have, or a property that is not a function;
- a method that returns a truthy value that is not `true`, such as `1` or `'yes'`;
- an `async` method, whose Promise is truthy but is not `true`;
- a name every object inherits, such as `constructor`, `toString`, `valueOf`, `hasOwnProperty` or `__proto__`. These return `false` and never throw;
- an action that is not a string, such as a symbol, which only code TypeScript does not check can pass.

That is the reason to call `can` rather than the method itself: `if (policy.archive())` on an `async` method is always taken, while `can` refuses it, and TypeScript refuses the name too.

`can` does not catch. If the action throws, the error reaches the caller unchanged.

### `authorize(policy, action)`

```ts
function authorize<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): void
```

Returns nothing when `can(policy, action)` is true and throws `NotAuthorizedError` otherwise. Use it on the server, where a denial should stop the request; map the error to a 403 in one place. Like `can`, it does not catch errors thrown by the action.

### `NotAuthorizedError`

```ts
class NotAuthorizedError extends Error {
  readonly name: 'NotAuthorizedError'
  readonly policy: string
  readonly action: string
  constructor(policy: string, action: string)
}
```

What `authorize` throws. `policy` is the policy's class name and `action` is the action that was denied; the message names both. It never holds the user or the resource, so it is safe to log and to serialize. Both `instanceof Error` and `instanceof NotAuthorizedError` hold.

The class name comes from the policy's constructor. If your bundler renames classes, `policy` holds the renamed name.

### `ActionOf<TPolicy>`

```ts
type ActionOf<TPolicy> = {
  [K in keyof TPolicy]: TPolicy[K] extends () => boolean ? K : never
}[keyof TPolicy] & string
```

The action names of a policy: its public methods that take nothing and return a boolean. For `PostPolicy` above it is `'update' | 'destroy'`. It leaves out `user` and `resource` (they are protected), private and protected methods, methods with a required parameter, `async` methods and properties that are not functions. `can` and `authorize` take it as their second argument, so a misspelled action is a compile error.

## What is not here

Role and flag names belong to your app and come in as type parameters. Organizations, memberships and several roles per user extend `CurrentUser` or replace it with your own user type. There are no async actions (resolve first, then decide), no scopes or policy registry, no React components and no denial reasons: a boolean is the contract.

## Prior art

[Pundit](https://github.com/varvet/pundit) for Ruby, and [pundit.js](https://github.com/pundit-community/pundit.js).

## License

MIT
