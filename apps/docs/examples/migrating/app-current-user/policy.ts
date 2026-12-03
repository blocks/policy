import { Policy as BasePolicy } from '@blocks/policy'
import type { CurrentUser } from './current-user'

/** The app's base policy, now one line: every policy's `this.user` is the app's CurrentUser. */
export abstract class Policy<TResource> extends BasePolicy<TResource, CurrentUser> {}
