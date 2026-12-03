import { Policy } from '@blocks/policy'

export interface Article {
  id: string
  authorId: string
  status: 'draft' | 'published'
  archived: boolean
}

export class ArticlePolicy extends Policy<Article> {
  view() {
    if (this.resource.status === 'published') return true
    return this.isAuthor() || this.isEditor()
  }

  update() {
    if (this.resource.archived) return false
    return this.isAuthor() || this.isEditor()
  }

  publish() {
    if (this.resource.archived) return false
    if (this.resource.status === 'published') return false
    return this.isEditor()
  }

  archive() {
    if (this.resource.archived) return false
    return this.isEditor()
  }

  private isAuthor() {
    return this.user.isOwner(this.resource.authorId)
  }

  private isEditor() {
    return this.user.hasRole('editor', 'admin')
  }
}
