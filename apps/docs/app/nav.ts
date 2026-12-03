export interface NavItem {
  title: string
  href: string
}

/** A collapsible group of pages inside a section. */
export interface NavGroup {
  title: string
  items: NavItem[]
}

export interface NavSection {
  title: string
  items?: NavItem[]
  groups?: NavGroup[]
}

/**
 * Every docs page, in reading order. The sidebar (NavList), the
 * previous/next links and every agent interface read this; a journey opens
 * every entry.
 */
export const nav: NavSection[] = [
  {
    title: 'Getting started',
    items: [{ title: 'Quickstart', href: '/getting-started/quickstart' }],
  },
  {
    title: 'Guides',
    items: [
      { title: 'Writing policies', href: '/guides/writing-policies' },
      { title: 'The current user', href: '/guides/current-user' },
      { title: 'Enforcing', href: '/guides/enforcing' },
      { title: 'Testing', href: '/guides/testing' },
      { title: 'Recipes', href: '/guides/recipes' },
      { title: 'Migrating', href: '/guides/migrating' },
    ],
  },
  {
    title: 'Reference',
    items: [{ title: 'API', href: '/reference/api' }],
  },
  {
    title: 'Agents',
    items: [
      { title: 'Using the docs from an agent', href: '/agents' },
      { title: 'Markdown and llms.txt', href: '/agents/markdown' },
      { title: 'MCP server', href: '/agents/mcp' },
    ],
  },
]

export const pages: NavItem[] = nav.flatMap((section) => [
  ...(section.items ?? []),
  ...(section.groups ?? []).flatMap((group) => group.items),
])
