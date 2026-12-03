import { describe, expect, test } from 'bun:test'
import * as library from './index.ts'
import { CurrentUser, type CurrentUserData, Policy } from './index.ts'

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

describe('Policy', () => {
  test('an action is a method called on the policy, deciding from the user and the resource', () => {
    expect(new PostPolicy(author, post).update()).toBe(true)
    expect(new PostPolicy(admin, post).update()).toBe(false)
    expect(new PostPolicy(admin, post).destroy()).toBe(true)
    expect(new PostPolicy(author, post).destroy()).toBe(false)
  })

  test('keeps the user and the resource it was constructed with', () => {
    class Echo extends Policy<Post> {
      parts() {
        return [this.user, this.resource] as const
      }
    }
    const [user, resource] = new Echo(author, post).parts()
    expect(user).toBe(author)
    expect(resource).toBe(post)
  })

  test('a resource with no owner is never owned', () => {
    expect(new PostPolicy(author, { ...post, authorId: null }).update()).toBe(false)
  })

  test('an action defined on a parent policy class works, and an override in a subclass wins', () => {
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
    expect(new ChildPolicy(author, post).view()).toBe(true)
    expect(new ChildPolicy(author, post).update()).toBe(true)
    expect(new ChildPolicy(admin, post).update()).toBe(false)
    expect(new GrandchildPolicy(admin, post).archive()).toBe(true)
    expect(new GrandchildPolicy(author, post).update()).toBe(false)
  })

  test('the user type can be anything the app passes', () => {
    interface Actor {
      userId: string
      membership: { role: 'owner' | 'member' } | null
    }
    class WorkspacePolicy extends Policy<{ id: string }, Actor> {
      manage() {
        return this.user.membership?.role === 'owner'
      }
    }
    expect(new WorkspacePolicy({ userId: 'u1', membership: { role: 'owner' } }, { id: 'w1' }).manage()).toBe(true)
    expect(new WorkspacePolicy({ userId: 'u1', membership: null }, { id: 'w1' }).manage()).toBe(false)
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
    expect(new LessonPolicy(teacher, { schoolId: 's1', teacherId: 't1' }).edit()).toBe(true)
    expect(new LessonPolicy(teacher, { schoolId: 's2', teacherId: 't1' }).edit()).toBe(false)
    expect(new PostPolicy(teacher, post).update()).toBe(false)
  })
})

describe('no runtime surface beyond this', () => {
  test('exports exactly the two values', () => {
    expect(Object.keys(library).sort()).toEqual(['CurrentUser', 'Policy'])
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
