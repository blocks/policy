// Claims on the API page that the package's own tests do not pin exactly.
import { expect, test } from 'bun:test'
import { type ActionOf, authorize, CurrentUser, can, NotAuthorizedError, Policy } from '@blocks/policy'
import { PostPolicy } from '../quickstart/post-policy'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
const assertType = <T extends true>(_value: T) => {}

const user = new CurrentUser({ id: 'u1', role: 'member' })

test("ActionOf<PostPolicy> is 'update' | 'destroy'", () => {
  assertType<Equal<ActionOf<PostPolicy>, 'update' | 'destroy'>>(true)
})

test('a name on Object.prototype denies even when the policy class defines it', () => {
  class Redefined extends Policy<null> {
    override hasOwnProperty() {
      return true
    }
    override isPrototypeOf() {
      return true
    }
    override propertyIsEnumerable() {
      return true
    }
  }
  const policy = new Redefined(user, null)
  for (const name of ['hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable'] as const) {
    expect(policy[name]()).toBe(true)
    expect(can(policy, name)).toBe(false)
    expect(() => authorize(policy, name)).toThrow(NotAuthorizedError)
  }
})

test('the message is exactly "<policy> does not allow <action>"', () => {
  let caught: unknown
  try {
    authorize(new PostPolicy(user, { id: 'p1', authorId: 'u2' }), 'update')
  } catch (error) {
    caught = error
  }
  expect(caught).toBeInstanceOf(NotAuthorizedError)
  expect((caught as NotAuthorizedError).message).toBe('PostPolicy does not allow update')
  expect(new NotAuthorizedError('InvoicePolicy', 'refund').message).toBe('InvoicePolicy does not allow refund')
})

test('a function-valued property counts as a method, and an optional parameter keeps a method an action', () => {
  class Shapes extends Policy<null> {
    publish = () => true
    preview(draft?: boolean) {
      return draft !== true
    }
  }
  assertType<Equal<ActionOf<Shapes>, 'publish' | 'preview'>>(true)
  const policy = new Shapes(user, null)
  expect(can(policy, 'publish')).toBe(true)
  expect(can(policy, 'preview')).toBe(true)
})
