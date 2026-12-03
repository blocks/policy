import { CurrentUser as BaseCurrentUser, type CurrentUserData as BaseCurrentUserData } from '@blocks/policy'

/** The app's flag names, as before. */
export type FeatureFlag = 'new-editor' | 'bulk-export'

export interface CurrentUserData extends BaseCurrentUserData<string, FeatureFlag> {
  emailVerified?: boolean
}

/** hasRole, isOwner and hasFlag now come from @blocks/policy. Only the app's own field is left. */
export class CurrentUser extends BaseCurrentUser<string, FeatureFlag> {
  readonly emailVerified: boolean

  constructor(data: CurrentUserData) {
    super(data)
    this.emailVerified = data.emailVerified ?? false
  }
}
