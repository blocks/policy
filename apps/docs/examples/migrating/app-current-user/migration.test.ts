import { expect, test } from 'bun:test'
import { authorize, can, CurrentUser as BaseCurrentUser, NotAuthorizedError } from '@blocks/policy'
import { CurrentUser } from './current-user'
import { ReportPolicy } from './report-policy'

const report = { ownerId: 'u1', shared: false }
const owner = new CurrentUser({ id: 'u1', role: 'editor', emailVerified: true, flags: { 'bulk-export': true } })
const unverified = new CurrentUser({ id: 'u1', role: 'editor', flags: { 'bulk-export': true } })
const stranger = new CurrentUser({ id: 'u2', role: 'editor', emailVerified: true, flags: { 'bulk-export': true } })

test('the app’s CurrentUser keeps its field and gains the base class', () => {
  expect(owner).toBeInstanceOf(BaseCurrentUser)
  expect(owner.emailVerified).toBe(true)
  expect(unverified.emailVerified).toBe(false)
  expect(owner.hasRole('editor')).toBe(true)
  expect(owner.hasFlag('new-editor')).toBe(false)
})

test('existing policies decide as before', () => {
  expect(new ReportPolicy(owner, report).view()).toBe(true)
  expect(new ReportPolicy(stranger, report).view()).toBe(false)
  expect(new ReportPolicy(stranger, { ...report, shared: true }).view()).toBe(true)
  expect(new ReportPolicy(owner, report).export()).toBe(true)
  expect(new ReportPolicy(unverified, report).export()).toBe(false)
})

test('and gain can and authorize', () => {
  expect(can(new ReportPolicy(owner, report), 'export')).toBe(true)
  expect(() => authorize(new ReportPolicy(stranger, report), 'view')).toThrow(NotAuthorizedError)
})

test('isOwner now refuses a missing owner', () => {
  expect(owner.isOwner(null)).toBe(false)
  expect(owner.isOwner(undefined)).toBe(false)
  expect(new CurrentUser({ id: '', role: 'editor' }).isOwner('')).toBe(false)
})
