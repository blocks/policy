# Changelog

## Unreleased

The first release of `@blocks/policy`.

- `Policy<TResource, TUser = CurrentUser>`: the base class for a policy, one class per resource and one method per action, constructed with `(user, resource)`.
- `CurrentUser<TRole, TFlag>` and `CurrentUserData`: who is acting, with `hasRole`, `isOwner` and `hasFlag`, typed by the app's role and flag names.
- An action is a method on the policy class, asked by calling it (`policy.update()`). The library throws nothing of its own; an app throws its own error when an action returns false.
- No dependencies, no side effects on import, under 1 kB minified and gzipped.
