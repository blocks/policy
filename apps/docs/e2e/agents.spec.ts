import { readFileSync } from 'node:fs'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { expect, test } from '@playwright/test'
import { pages } from '../app/nav'

// Absolute links in the Markdown name the configured origin; the journeys
// follow them on the server under test by path.
const pathOf = (url: string) => new URL(url).pathname

const markdownType = 'text/markdown; charset=utf-8'

/** Text to match literally inside a RegExp. */
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

test('/llms.txt lists every nav page and each link returns Markdown', async ({ request }) => {
  const index = await request.get('/llms.txt')
  expect(index.status()).toBe(200)
  expect(index.headers()['content-type']).toBe('text/plain; charset=utf-8')
  const llms = await index.text()
  expect(llms).toMatch(/^# Blocks Policy\n\n> /)
  // The docs' sections come first, then the agent interfaces (one of which,
  // the MCP endpoint, shares a title with its page).
  const [docs = '', resources = ''] = llms.split('\n## Agent resources\n')
  expect(resources).toContain('/mcp): ')

  for (const { title, href } of pages) {
    // Listed once, linked to its Markdown, with what it's for.
    const entries = [...docs.matchAll(new RegExp(`^- \\[${literal(title)}\\]\\(([^)]+)\\): \\S`, 'gm'))]
    expect(entries, href).toHaveLength(1)
    const url = entries[0]?.[1] ?? ''
    expect(pathOf(url), href).toBe(`${href}.md`)

    const page = await request.get(pathOf(url))
    expect(page.status(), href).toBe(200)
    expect(page.headers()['content-type'], href).toBe(markdownType)
    expect(page.headers().link, href).toMatch(new RegExp(`${literal(href)}>; rel="canonical"$`))
    const markdown = await page.text()
    expect(markdown, href).toMatch(new RegExp(`^# ${literal(title)}\n`))
    expect(markdown, href).not.toContain('export const metadata')
  }
})

test('a page URL with Accept: text/markdown and the same URL with .md return the same Markdown', async ({ request }) => {
  for (const href of ['/', ...pages.map((page) => page.href)]) {
    const markdownUrl = href === '/' ? '/index.md' : `${href}.md`
    const explicit = await request.get(markdownUrl)
    expect(explicit.status(), href).toBe(200)
    const asked = await request.get(href, { headers: { Accept: 'text/markdown' } })
    expect(asked.status(), href).toBe(200)
    expect(asked.headers()['content-type'], href).toBe(markdownType)
    expect(asked.headers().vary, href).toContain('Accept')
    expect(await asked.text(), href).toBe(await explicit.text())
  }

  // A browser, or a client that rates HTML higher, gets the page.
  const browser = await request.get('/reference/api', { headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' } })
  expect(browser.headers()['content-type']).toContain('text/html')
  const ranked = await request.get('/reference/api', { headers: { Accept: 'text/markdown;q=0.5, text/html' } })
  expect(ranked.headers()['content-type']).toContain('text/html')

  // An example is its file's text, the file the tests run.
  const example = readFileSync(new URL('../examples/quickstart/post-policy.ts', import.meta.url), 'utf8').trimEnd()
  const quickstart = await (await request.get('/getting-started/quickstart.md')).text()
  expect(quickstart).toContain(
    `**Example: A policy for posts** (\`examples/quickstart/post-policy.ts\`)\n\n\`\`\`ts\n${example}\n\`\`\``,
  )
})

test('/llms-full.txt contains every page', async ({ request }) => {
  const response = await request.get('/llms-full.txt')
  expect(response.status()).toBe(200)
  const full = await response.text()
  expect(full).toMatch(/^# Blocks Policy: the complete docs\n/)
  expect(full).toContain(`${pages.length} documents, complete and in reading order.`)
  let at = -1
  for (const { title, href } of pages) {
    // In reading order, under its header, and whole.
    const header = full.indexOf(`title: ${title}\n`, at + 1)
    expect(header, href).toBeGreaterThan(at)
    at = header
    expect(full.slice(header), href).toMatch(new RegExp(`^title: .+\nsection: .+\nurl: \\S+${literal(href)}\nmarkdown: \\S+${literal(href)}\\.md\n`))
    const markdown = await (await request.get(`${href}.md`)).text()
    expect(full, href).toContain(markdown)
  }
})

test('/mcp lists its tools and returns a page', async ({ baseURL, request }) => {
  const client = new Client({ name: 'docs-journey', version: '1.0.0' })
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', baseURL)))
  try {
    expect(client.getServerVersion()?.name).toBe('blocks-policy')
    expect(client.getInstructions()).toContain('search_docs')
    const { tools } = await client.listTools()
    expect(tools.map((tool) => tool.name).sort()).toEqual(['get_doc', 'search_docs'])
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true)

    const search = await client.callTool({ name: 'search_docs', arguments: { query: 'NotAuthorizedError', limit: 5 } })
    const { results } = search.structuredContent as { results: { title: string; uri: string; url: string }[] }
    expect(results.length).toBeGreaterThan(0)
    expect(results.map((result) => result.uri)).toContain('blocks://policy/reference/api')

    // get_doc returns exactly the page's Markdown, from any form of its path.
    const markdown = await (await request.get('/reference/api.md')).text()
    const origin = new URL(results[0]?.url ?? '').origin
    for (const path of ['/reference/api', 'reference/api', 'blocks://policy/reference/api', `${origin}/reference/api.md`]) {
      const doc = await client.callTool({ name: 'get_doc', arguments: { path } })
      expect(doc.isError, path).toBeFalsy()
      expect((doc.content as { type: string; text: string }[])[0]?.text, path).toBe(markdown)
    }
    for (const path of ['/etc/passwd', '../app/nav.ts', 'https://example.com/reference/api']) {
      const refused = await client.callTool({ name: 'get_doc', arguments: { path } })
      expect(refused.isError, path).toBe(true)
    }

    // Every page is a resource too.
    const { resources } = await client.listResources()
    expect(resources.map((resource) => resource.uri)).toEqual(pages.map((page) => `blocks://policy${page.href}`))
    const read = await client.readResource({ uri: 'blocks://policy/guides/writing-policies' })
    expect((read.contents[0] as { text: string }).text).toBe(await (await request.get('/guides/writing-policies.md')).text())
  } finally {
    await client.close()
  }

  // It's an endpoint for MCP clients, not a page.
  expect((await request.get('/mcp')).status()).toBe(405)
})

test('an unknown .md URL is a 404 that points to /llms.txt', async ({ request }) => {
  for (const path of ['/reference/scopes.md', '/guides/writing-policies/extra.md', '/app/nav.ts.md']) {
    const missing = await request.get(path)
    expect(missing.status(), path).toBe(404)
    expect(missing.headers()['content-type'], path).toBe(markdownType)
    expect(await missing.text(), path).toContain('/llms.txt lists every page')
  }
})
