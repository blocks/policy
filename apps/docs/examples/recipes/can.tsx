import { type ActionOf, can } from '@blocks/policy'
import type { ReactNode } from 'react'

export interface CanProps<TPolicy extends object> {
  policy: TPolicy
  action: ActionOf<TPolicy>
  children: ReactNode
  /** What to render when the policy denies. Nothing by default. */
  fallback?: ReactNode
}

/** Renders its children when the policy allows the action. The server still checks. */
export function Can<TPolicy extends object>({ policy, action, children, fallback = null }: CanProps<TPolicy>) {
  return <>{can(policy, action) ? children : fallback}</>
}
