import { expect, test } from 'bun:test'
import { type Invoice, InvoicePolicy, Member, type MembershipRole } from './organization'

const invoice: Invoice = { id: 'i1', organizationId: 'o1', createdBy: 'u1', paid: false }
const paid: Invoice = { ...invoice, paid: true }
const member = (id: string, role: MembershipRole, organizationId = 'o1') => new Member({ id, role, organizationId })

test('nothing is allowed outside the member’s organization', () => {
  const owner = member('u1', 'owner', 'o2')
  for (const action of ['view', 'update', 'refund'] as const) {
    expect(new InvoicePolicy(owner, invoice)[action]()).toBe(false)
    expect(new InvoicePolicy(owner, paid)[action]()).toBe(false)
  }
})

test('inside it, the membership role decides', () => {
  expect(new InvoicePolicy(member('u9', 'viewer'), invoice).view()).toBe(true)
  expect(new InvoicePolicy(member('u9', 'viewer'), invoice).update()).toBe(false)
  expect(new InvoicePolicy(member('u1', 'viewer'), invoice).update()).toBe(false)
  expect(new InvoicePolicy(member('u1', 'member'), invoice).update()).toBe(true)
  expect(new InvoicePolicy(member('u9', 'member'), invoice).update()).toBe(false)
  expect(new InvoicePolicy(member('u9', 'admin'), invoice).update()).toBe(true)
  expect(new InvoicePolicy(member('u9', 'admin'), paid).update()).toBe(false)
  expect(new InvoicePolicy(member('u9', 'admin'), invoice).refund()).toBe(false)
  expect(new InvoicePolicy(member('u9', 'owner'), paid).refund()).toBe(true)
  expect(new InvoicePolicy(member('u1', 'member'), paid).refund()).toBe(false)
})
