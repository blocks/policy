import { describe, expect, test } from 'bun:test'
import * as library from './index.ts'
import { authorize, CurrentUser, type CurrentUserData, can, NotAuthorizedError, Policy } from './index.ts'

interface Post {
  id: string
  authorId: string | null
  body: string
}

class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId)
  }
  destroy() {
    return this.user.hasRole('admin')
  }
}

const author = new CurrentUser({ id: 'u1', role: 'member' })
const admin = new CurrentUser({ id: 'u2', role: 'admin' })
const post: Post = { id: 'p1', authorId: 'u1', body: 'secret body' }

// Policies whose methods break the contract at runtime. The casts stand in for
// untyped callers; the type-level refusals are pinned in types.test-d.ts.
class LoosePolicy extends Policy<null> {
  allowed() {
    return true
  }
  denied() {
    return false
  }
  one() {
    return 1
  }
  yes() {
    return 'yes'
  }
  object() {
    return {}
  }
  async later() {
    return true
  }
  arrow = () => true
  flag = true
  label = 'allowed'
  self() {
    return this instanceof LoosePolicy
  }
}

const loose = new LoosePolicy(author, null)
const canLoose = (action: string) => can(loose, action as never)
const authorizeLoose = (action: string) => authorize(loose, action as never)

describe('deny by default', () => {
  test('a method that returns true allows, and false denies', () => {
    expect(can(new PostPolicy(author, post), 'update')).toBe(true)
    expect(can(new PostPolicy(admin, post), 'update')).toBe(false)
    expect(can(new PostPolicy(admin, post), 'destroy')).toBe(true)
    expect(can(new PostPolicy(author, post), 'destroy')).toBe(false)
    expect(canLoose('allowed')).toBe(true)
    expect(canLoose('denied')).toBe(false)
  })

  test('the method is called on the policy', () => {
    expect(canLoose('self')).toBe(true)
  })

  test('a function-valued property counts as a method', () => {
    expect(canLoose('arrow')).toBe(true)
  })

  test('an unknown name denies', () => {
    expect(canLoose('missing')).toBe(false)
    expect(canLoose('')).toBe(false)
  })

  test('a property that is not a function denies, even when truthy', () => {
    expect(canLoose('flag')).toBe(false)
    expect(canLoose('label')).toBe(false)
  })

  test('a truthy value that is not exactly true denies', () => {
    expect(canLoose('one')).toBe(false)
    expect(canLoose('yes')).toBe(false)
    expect(canLoose('object')).toBe(false)
  })

  test('an async method denies even when it resolves to true', async () => {
    expect(canLoose('later')).toBe(false)
    expect(await loose.later()).toBe(true)
  })

  test('authorize throws for every denial and returns nothing when allowed', () => {
    expect(authorize(new PostPolicy(author, post), 'update')).toBeUndefined()
    for (const action of ['denied', 'one', 'yes', 'object', 'later', 'missing', 'flag', 'label']) {
      expect(() => authorizeLoose(action)).toThrow(NotAuthorizedError)
    }
  })
})

describe('inherited names never allow', () => {
  const named = ['toString', 'valueOf', 'hasOwnProperty', '__proto__', 'constructor']

  test.each(named)('%s is false from can and NotAuthorizedError from authorize', (action) => {
    expect(() => canLoose(action)).not.toThrow()
    expect(canLoose(action)).toBe(false)
    expect(() => authorizeLoose(action)).toThrow(NotAuthorizedError)
  })

  test('no name on Object.prototype allows or throws from the library', () => {
    for (const action of Object.getOwnPropertyNames(Object.prototype)) {
      expect(canLoose(action)).toBe(false)
      expect(() => authorizeLoose(action)).toThrow(NotAuthorizedError)
    }
  })

  test('an action that is not a string denies, and authorize still throws NotAuthorizedError', () => {
    const symbolic = Symbol('allowed')
    const policy = Object.assign(new LoosePolicy(author, null), { [symbolic]: () => true })
    for (const action of [symbolic, Symbol.iterator, 1, null, undefined, {}, ['allowed']]) {
      expect(can(policy, action as never)).toBe(false)
      let thrown: unknown
      try {
        authorize(policy, action as never)
      } catch (error) {
        thrown = error
      }
      expect(thrown).toBeInstanceOf(NotAuthorizedError)
      expect(typeof (thrown as NotAuthorizedError).action).toBe('string')
    }
  })

  test('a key that changes each time it is read cannot reach an inherited name', () => {
    // Stands in for an untyped caller passing an object whose string form
    // changes between the inherited-name check and the property read.
    const shifting = (inherited: string) => {
      let reads = 0
      return { toString: () => (reads++ === 0 ? 'allowed' : inherited) }
    }
    class OwnUndefined extends Policy<null> {
      undefined = true
    }
    expect(() => can(loose, shifting('constructor') as never)).not.toThrow()
    expect(can(loose, shifting('constructor') as never)).toBe(false)
    expect(can(new OwnUndefined(author, null), shifting('hasOwnProperty') as never)).toBe(false)
  })

  test('a policy class that redefines one of them is still denied', () => {
    class Redefining extends Policy<null> {
      override toString() {
        return true as unknown as string
      }
      override valueOf() {
        return true
      }
      override hasOwnProperty() {
        return true
      }
    }
    const names = Object.getOwnPropertyNames(Object.prototype).filter((name) => name !== 'constructor')
    for (const name of names) {
      if (name === 'toString' || name === 'valueOf' || name === 'hasOwnProperty') continue
      Object.defineProperty(Redefining.prototype, name, { value: () => true, configurable: true, writable: true })
    }
    const redefining = new Redefining(author, null)
    for (const name of names) {
      expect((redefining as unknown as Record<string, () => unknown>)[name]?.()).toBe(true)
      expect(can(redefining, name as never)).toBe(false)
      expect(() => authorize(redefining, name as never)).toThrow(NotAuthorizedError)
    }
    expect(can(redefining, 'constructor' as never)).toBe(false)
  })

  test('the same holds for a plain object policy', () => {
    const plain = { allowed: () => true }
    expect(can(plain, 'allowed')).toBe(true)
    for (const action of named) {
      expect(can(plain, action as 'allowed')).toBe(false)
    }
  })
})

describe('inherited actions', () => {
  class BasePolicy extends Policy<Post> {
    view() {
      return true
    }
    update() {
      return this.user.isOwner(this.resource.authorId)
    }
  }
  class ChildPolicy extends BasePolicy {
    archive() {
      return this.user.hasRole('admin')
    }
  }
  class GrandchildPolicy extends ChildPolicy {
    override update() {
      return false
    }
  }

  test('an action defined on a parent policy class works with can and authorize', () => {
    expect(can(new ChildPolicy(author, post), 'view')).toBe(true)
    expect(can(new ChildPolicy(author, post), 'update')).toBe(true)
    expect(can(new ChildPolicy(admin, post), 'update')).toBe(false)
    expect(can(new GrandchildPolicy(author, post), 'view')).toBe(true)
    expect(can(new GrandchildPolicy(admin, post), 'archive')).toBe(true)
    expect(authorize(new GrandchildPolicy(author, post), 'view')).toBeUndefined()
    expect(() => authorize(new ChildPolicy(admin, post), 'update')).toThrow(NotAuthorizedError)
  })

  test('an override in a subclass wins', () => {
    expect(can(new GrandchildPolicy(author, post), 'update')).toBe(false)
    expect(() => authorize(new GrandchildPolicy(author, post), 'update')).toThrow('GrandchildPolicy does not allow update')
  })
})

describe('errors in a policy method propagate', () => {
  const failure = new Error('lookup failed')
  class FailingPolicy extends Policy<null> {
    check(): boolean {
      throw failure
    }
  }
  const failing = new FailingPolicy(author, null)

  test('can does not catch', () => {
    expect(() => can(failing, 'check')).toThrow(failure)
  })

  test('authorize does not catch or wrap', () => {
    let thrown: unknown
    try {
      authorize(failing, 'check')
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBe(failure)
    expect(thrown).not.toBeInstanceOf(NotAuthorizedError)
  })
})

describe('NotAuthorizedError', () => {
  const secretUser = new CurrentUser({ id: 'user-secret-id', role: 'member', flags: { beta: true } })
  const secretPost: Post = { id: 'post-secret-id', authorId: 'someone-else', body: 'secret body' }

  function denial(): NotAuthorizedError {
    try {
      authorize(new PostPolicy(secretUser, secretPost), 'destroy')
    } catch (error) {
      if (error instanceof NotAuthorizedError) return error
      throw error
    }
    throw new Error('authorize did not throw')
  }

  test('is an Error and a NotAuthorizedError', () => {
    const error = denial()
    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(NotAuthorizedError)
    expect(error.name).toBe('NotAuthorizedError')
  })

  test("carries the policy's class name and the action", () => {
    const error = denial()
    expect(error.policy).toBe('PostPolicy')
    expect(error.action).toBe('destroy')
    expect(error.message).toBe('PostPolicy does not allow destroy')
    expect(new NotAuthorizedError('InvoicePolicy', 'refund').message).toBe('InvoicePolicy does not allow refund')
  })

  test('never carries the user or the resource', () => {
    const error = denial()
    const values = Object.getOwnPropertyNames(error).map((key) => (error as unknown as Record<string, unknown>)[key])
    for (const value of values) {
      expect(value).not.toBe(secretUser)
      expect(value).not.toBe(secretPost)
      expect(typeof value === 'object' && value !== null).toBe(false)
    }
    expect(error.cause).toBeUndefined()
    const serialized = JSON.stringify({ ...error, message: error.message })
    expect(JSON.parse(serialized)).toEqual({
      name: 'NotAuthorizedError',
      policy: 'PostPolicy',
      action: 'destroy',
      message: error.message,
    })
    for (const secret of ['user-secret-id', 'post-secret-id', 'someone-else', 'secret body', 'member', 'beta']) {
      expect(serialized).not.toContain(secret)
      expect(String(error)).not.toContain(secret)
    }
  })
})

describe('CurrentUser', () => {
  test('keeps the id and role it was given', () => {
    expect(author.id).toBe('u1')
    expect(author.role).toBe('member')
  })

  test('hasRole is true for any matching role and false with no arguments', () => {
    expect(admin.hasRole('admin')).toBe(true)
    expect(admin.hasRole('member', 'admin')).toBe(true)
    expect(admin.hasRole('member')).toBe(false)
    expect(admin.hasRole()).toBe(false)
  })

  test('isOwner matches the id and is never true for null, undefined or an empty string', () => {
    expect(author.isOwner('u1')).toBe(true)
    expect(author.isOwner('u2')).toBe(false)
    expect(author.isOwner(null)).toBe(false)
    expect(author.isOwner(undefined)).toBe(false)
    expect(author.isOwner('')).toBe(false)
    expect(new CurrentUser({ id: '', role: 'member' }).isOwner('')).toBe(false)
  })

  test('hasFlag is true only for a flag set to exactly true', () => {
    const flags = { on: true, off: false, one: 1, text: 'true', nothing: null } as unknown as CurrentUserData['flags']
    const user = new CurrentUser({ id: 'u3', role: 'member', flags })
    expect(user.hasFlag('on')).toBe(true)
    expect(user.hasFlag('off')).toBe(false)
    expect(user.hasFlag('one')).toBe(false)
    expect(user.hasFlag('text')).toBe(false)
    expect(user.hasFlag('nothing')).toBe(false)
    expect(user.hasFlag('missing')).toBe(false)
    expect(user.hasFlag('toString')).toBe(false)
    expect(author.hasFlag('on')).toBe(false)
  })

  test('hasFlag ignores a flag the flags object only inherits', () => {
    const inherited = Object.create({ beta: true }) as Record<string, boolean>
    expect(new CurrentUser({ id: 'u4', role: 'member', flags: inherited }).hasFlag('beta')).toBe(false)
    const polluted = Object.prototype as unknown as Record<string, unknown>
    polluted.beta = true
    try {
      expect(author.hasFlag('beta')).toBe(false)
      expect(new CurrentUser({ id: 'u5', role: 'member', flags: { other: true } }).hasFlag('beta')).toBe(false)
    } finally {
      delete polluted.beta
    }
    const bare = Object.assign(Object.create(null), { beta: true }) as Record<string, boolean>
    expect(new CurrentUser({ id: 'u6', role: 'member', flags: bare }).hasFlag('beta')).toBe(true)
  })

  test('flags defaults to an empty object', () => {
    expect(author.flags).toEqual({})
  })

  test('a subclass keeps all three methods and can add fields', () => {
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
    expect(teacher).toBeInstanceOf(CurrentUser)
    expect(teacher.schoolId).toBe('s1')
    expect(teacher.hasRole('teacher')).toBe(true)
    expect(teacher.hasRole('school_admin')).toBe(false)
    expect(teacher.isOwner('t1')).toBe(true)
    expect(teacher.hasFlag('unified-import-alpha')).toBe(true)

    class LessonPolicy extends Policy<{ schoolId: string; teacherId: string }, AppUser> {
      edit() {
        return this.user.schoolId === this.resource.schoolId && this.user.isOwner(this.resource.teacherId)
      }
    }
    expect(can(new LessonPolicy(teacher, { schoolId: 's1', teacherId: 't1' }), 'edit')).toBe(true)
    expect(can(new LessonPolicy(teacher, { schoolId: 's2', teacherId: 't1' }), 'edit')).toBe(false)
    expect(can(new PostPolicy(teacher, post), 'update')).toBe(false)
  })
})

describe('no runtime surface beyond this', () => {
  test('exports exactly the five values', () => {
    expect(Object.keys(library).sort()).toEqual(['CurrentUser', 'NotAuthorizedError', 'Policy', 'authorize', 'can'])
  })

  test('importing adds no globals and touches no prototypes', async () => {
    const globals = Object.getOwnPropertyNames(globalThis).sort()
    const objectPrototype = Object.getOwnPropertyNames(Object.prototype).sort()
    const errorPrototype = Object.getOwnPropertyNames(Error.prototype).sort()
    const fresh = await import(`./index.ts?fresh=${Date.now()}`)
    expect(fresh).not.toBe(library)
    expect(Object.getOwnPropertyNames(globalThis).sort()).toEqual(globals)
    expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(objectPrototype)
    expect(Object.getOwnPropertyNames(Error.prototype).sort()).toEqual(errorPrototype)
  })

  test('Policy adds no methods of its own', () => {
    expect(Object.getOwnPropertyNames(Policy.prototype)).toEqual(['constructor'])
  })
})
