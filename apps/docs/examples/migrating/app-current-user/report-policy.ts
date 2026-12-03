// Unchanged: it still imports the app's own Policy.
import { Policy } from './policy'

export interface Report {
  ownerId: string
  shared: boolean
}

export class ReportPolicy extends Policy<Report> {
  view() {
    return this.resource.shared || this.user.isOwner(this.resource.ownerId)
  }

  export() {
    if (!this.user.emailVerified) return false
    return this.user.hasFlag('bulk-export') && this.view()
  }
}
