// The app's own models, simplified. They stay in the app, unchanged.
export interface User {
  id: string
  email: string
}

export interface Organization {
  id: string
  name: string
}

export interface Membership {
  userId: string
  organizationId: string
  role: 'admin' | 'member' | 'viewer'
}
