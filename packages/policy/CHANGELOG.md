# Changelog

## Unreleased

The first release of `@blocks/policy`.

- `Policy<TResource, TUser = CurrentUser>`: the base class for a policy, one class per resource and one method per action, constructed with `(user, resource)`.
- `CurrentUser<TRole, TFlag>` and `CurrentUserData`: who is acting, with `hasRole`, `isOwner` and `hasFlag`, typed by the app's role and flag names.
- `can(policy, action)`: allows only when the action is a method that returns exactly `true`; unknown names, inherited names, non-boolean results and async actions deny.
- `authorize(policy, action)`: throws `NotAuthorizedError`, which carries the policy's class name and the action and never the user or the resource.
- `ActionOf<TPolicy>`: a policy's action names, so a misspelled action is a compile error.
- No dependencies, no side effects on import, under 1 kB minified and gzipped.
