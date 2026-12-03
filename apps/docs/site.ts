/**
 * The docs' public address. Set DOCS_ORIGIN to the deployed address when the
 * docs are deployed: the sitemap, robots.txt, canonical links and every
 * agent interface (Markdown links, llms.txt, the MCP server) use it.
 */
export const siteUrl = new URL(process.env.DOCS_ORIGIN ?? 'http://localhost:4410')

/** An absolute URL on the docs site for a root-relative path. */
export const absoluteUrl = (path: string) => new URL(path, siteUrl).href

export const siteTitle = 'Blocks Policy'
export const siteDescription =
  'Authorization in plain classes: one class per resource, one method per action, every method returns a boolean.'

/** The repository, for links to source files. */
export const repositoryUrl = 'https://github.com/blocks/policy'
