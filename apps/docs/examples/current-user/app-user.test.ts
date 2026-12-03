import { expect, test } from 'bun:test'
import { CurrentUser, can, Policy } from '@blocks/policy'
import { AppUser, type Project, ProjectPolicy } from './app-user'

const project: Project = { id: 'p1', teamId: 't1' }
const editor = new AppUser({ id: 'u1', role: 'editor', teamId: 't1', flags: { 'bulk-export': true } })
const editorWithoutFlag = new AppUser({ id: 'u2', role: 'editor', teamId: 't1' })
const viewer = new AppUser({ id: 'u3', role: 'viewer', teamId: 't1', flags: { 'bulk-export': true } })
const otherTeam = new AppUser({ id: 'u4', role: 'admin', teamId: 't2', flags: { 'bulk-export': true } })

test('the policy reads the added field and the typed role and flag', () => {
  expect(can(new ProjectPolicy(editor, project), 'view')).toBe(true)
  expect(can(new ProjectPolicy(otherTeam, project), 'view')).toBe(false)
  expect(can(new ProjectPolicy(editor, project), 'download')).toBe(true)
  expect(can(new ProjectPolicy(editorWithoutFlag, project), 'download')).toBe(false)
  expect(can(new ProjectPolicy(viewer, project), 'download')).toBe(false)
  expect(can(new ProjectPolicy(otherTeam, project), 'download')).toBe(false)
})

test('an AppUser is still a CurrentUser, with all three methods', () => {
  expect(editor).toBeInstanceOf(CurrentUser)
  expect(editor.isOwner('u1')).toBe(true)

  // A policy declared with the default user accepts it.
  class NotePolicy extends Policy<{ authorId: string }> {
    edit() {
      return this.user.isOwner(this.resource.authorId)
    }
  }
  expect(can(new NotePolicy(editor, { authorId: 'u1' }), 'edit')).toBe(true)
})

test('a policy on AppPolicy refuses a plain CurrentUser at compile time', () => {
  const plain = new CurrentUser({ id: 'u1', role: 'editor' })
  // @ts-expect-error a CurrentUser has no teamId
  const policy = new ProjectPolicy(plain, project)
  expect(policy.view()).toBe(false)
})
