import { CurrentUser } from '@blocks/policy'

export type Role = 'viewer' | 'editor' | 'admin'
export type Flag = 'bulk-export' | 'new-editor'

export const user = new CurrentUser<Role, Flag>({ id: 'u1', role: 'editor', flags: { 'bulk-export': true } })

export const isEditor = user.hasRole('editor', 'admin')

// @ts-expect-error 'edtior' is not a Role
user.hasRole('edtior')

// @ts-expect-error 'bulk-exports' is not a Flag
user.hasFlag('bulk-exports')

// @ts-expect-error 'owner' is not a Role, so the data is refused too
new CurrentUser<Role, Flag>({ id: 'u2', role: 'owner' })

// Without type parameters, any role and flag name is accepted.
const untyped = new CurrentUser({ id: 'u3', role: 'editor' })
export const anyName = untyped.hasRole('edtior')
