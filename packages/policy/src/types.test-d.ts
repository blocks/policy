// Type-level tests, checked by `tsc --noEmit` (bun run typecheck) and never run.
// Each @ts-expect-error fails the typecheck if the line below it compiles.
import { type ActionOf, authorize, CurrentUser, type CurrentUserData, can, Policy } from './index.ts'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
function assertType<T extends true>(_value: T): void {}

interface Post {
  authorId: string
}

class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId)
  }
  destroy(): boolean {
    return this.user.hasRole('admin')
  }
  publish = () => true
  async archive() {
    return true
  }
  transfer(toUserId: string) {
    return toUserId !== this.resource.authorId
  }
  preview(draft?: boolean) {
    return draft !== true
  }
  title = 'not an action'
  count() {
    return 1
  }
  private secret() {
    return true
  }
  protected guarded() {
    return this.secret()
  }
}

const user = new CurrentUser({ id: 'u1', role: 'member' })
const policy = new PostPolicy(user, { authorId: 'u1' })

// ActionOf is exactly the public methods that take nothing and return a boolean:
// not user, resource, private or protected members, a required parameter, an
// async method, a non-boolean return or a non-function property.
assertType<Equal<ActionOf<PostPolicy>, 'update' | 'destroy' | 'publish' | 'preview'>>(true)

can(policy, 'update')
can(policy, 'publish')
authorize(policy, 'destroy')
authorize(policy, 'preview')

// @ts-expect-error a misspelled action
can(policy, 'udpate')
// @ts-expect-error a misspelled action
authorize(policy, 'destory')
// @ts-expect-error an async method is not an action
can(policy, 'archive')
// @ts-expect-error an async method is not an action
authorize(policy, 'archive')
// @ts-expect-error a method with a required parameter is not an action
can(policy, 'transfer')
// @ts-expect-error a method with a required parameter is not an action
authorize(policy, 'transfer')
// @ts-expect-error a method that does not return a boolean is not an action
can(policy, 'count')
// @ts-expect-error a property that is not a method is not an action
can(policy, 'title')
// @ts-expect-error protected members are not actions
can(policy, 'user')
// @ts-expect-error protected members are not actions
can(policy, 'resource')
// @ts-expect-error protected members are not actions
can(policy, 'guarded')
// @ts-expect-error private members are not actions
can(policy, 'secret')
// @ts-expect-error inherited Object names are not actions
can(policy, 'toString')
// @ts-expect-error inherited Object names are not actions
can(policy, 'constructor')

// @ts-expect-error the user and resource are protected
policy.user
// @ts-expect-error the user and resource are protected
policy.resource

// With the default type parameters any role and flag name is accepted.
user.hasRole('admin', 'member', 'anything')
user.hasFlag('any-flag')
assertType<Equal<typeof user, CurrentUser<string, string>>>(true)
const flagged = new CurrentUser({ id: 'u2', role: 'admin', flags: { beta: true } })
flagged.hasRole('member')
flagged.hasFlag('gamma')

// With CurrentUser<Role, Flag> the names are checked.
type Role = 'teacher' | 'school_admin'
type Flag = 'unified-import-alpha'

class AppUser extends CurrentUser<Role, Flag> {
  readonly schoolId: string
  constructor(data: CurrentUserData<Role, Flag> & { schoolId: string }) {
    super(data)
    this.schoolId = data.schoolId
  }
}

const teacher = new AppUser({ id: 't1', role: 'teacher', schoolId: 's1', flags: { 'unified-import-alpha': true } })
teacher.hasRole('teacher', 'school_admin')
teacher.hasFlag('unified-import-alpha')
// @ts-expect-error a misspelled role
teacher.hasRole('techer')
// @ts-expect-error a misspelled flag
teacher.hasFlag('unified-import-beta')
// @ts-expect-error a misspelled role in the data
new AppUser({ id: 't2', role: 'admin', schoolId: 's1' })
// @ts-expect-error a misspelled flag in the data
new AppUser({ id: 't2', role: 'teacher', schoolId: 's1', flags: { 'unified-import': true } })

const typed = new CurrentUser<Role, Flag>({ id: 't3', role: 'school_admin' })
// @ts-expect-error a misspelled role
typed.hasRole('admin')
// @ts-expect-error a misspelled flag
typed.hasFlag('beta')

// An instance of a CurrentUser subclass is accepted by a policy declared with the default user.
const teacherPolicy = new PostPolicy(teacher, { authorId: 't1' })
can(teacherPolicy, 'update')
const typedPolicy = new PostPolicy(typed, { authorId: 't1' })
can(typedPolicy, 'destroy')

// A policy declared with the app's user sees its fields and checked names.
abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}
class LessonPolicy extends AppPolicy<{ schoolId: string }> {
  edit() {
    return this.user.schoolId === this.resource.schoolId && this.user.hasRole('teacher')
  }
  review() {
    // @ts-expect-error a misspelled role inside a policy
    return this.user.hasRole('principal')
  }
}
assertType<Equal<ActionOf<LessonPolicy>, 'edit' | 'review'>>(true)
can(new LessonPolicy(teacher, { schoolId: 's1' }), 'edit')
// @ts-expect-error the base CurrentUser lacks the app's fields
new LessonPolicy(user, { schoolId: 's1' })

// Actions defined on a parent policy class are actions of the subclass.
class ArchivablePostPolicy extends PostPolicy {
  archiveNow() {
    return this.user.hasRole('admin')
  }
}
assertType<Equal<ActionOf<ArchivablePostPolicy>, 'update' | 'destroy' | 'publish' | 'preview' | 'archiveNow'>>(true)
can(new ArchivablePostPolicy(user, { authorId: 'u1' }), 'update')
authorize(new ArchivablePostPolicy(user, { authorId: 'u1' }), 'archiveNow')

// TUser is unconstrained: an app passes its own actor type.
interface Actor {
  user: { id: string }
  membership: { role: 'owner' | 'member' } | null
}
class WorkspacePolicy extends Policy<{ id: string }, Actor> {
  manage() {
    return this.actorIsOwner()
  }
  private actorIsOwner() {
    return this.user.membership?.role === 'owner'
  }
}
assertType<Equal<ActionOf<WorkspacePolicy>, 'manage'>>(true)
can(new WorkspacePolicy({ user: { id: 'u1' }, membership: null }, { id: 'w1' }), 'manage')

// can and authorize return boolean and void.
assertType<Equal<ReturnType<typeof can>, boolean>>(true)
assertType<Equal<ReturnType<typeof authorize>, void>>(true)
