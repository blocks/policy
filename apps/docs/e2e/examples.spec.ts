import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { pages } from '../app/nav'

const exampleText = (src: string) => readFileSync(new URL(`../examples/${src}`, import.meta.url), 'utf8').trimEnd()

/** The examples a page's Markdown shows: each one's title and file. */
function examplesIn(markdown: string) {
  return [...markdown.matchAll(/^\*\*Example: (.+)\*\* \(`examples\/(.+)`\)$/gm)].map(([, title = '', src = '']) => ({ title, src }))
}

/** The fenced code blocks of a page's Markdown, with the line before each. */
function fencesIn(markdown: string) {
  const lines = markdown.split('\n')
  const fences: { language: string; before: string }[] = []
  for (let at = 0; at < lines.length; at++) {
    const open = /^(`{3,})(\S*)$/.exec(lines[at] ?? '')
    if (!open) continue
    const before = lines.slice(0, at).reverse().find((line) => line.trim() !== '') ?? ''
    fences.push({ language: open[2] ?? '', before })
    const close = lines.findIndex((line, index) => index > at && line === open[1])
    at = close === -1 ? lines.length : close
  }
  return fences
}

test('every example on every page is the text of its file', async ({ page, request }) => {
  let total = 0
  for (const { href } of pages) {
    const markdown = await (await request.get(`${href}.md`)).text()
    const examples = examplesIn(markdown)
    if (examples.length === 0) continue
    await page.goto(href)
    for (const { title, src } of examples) {
      const text = exampleText(src)
      expect(markdown, `${href} ${src}`).toContain(`\`\`\`${src.endsWith('.tsx') ? 'tsx' : 'ts'}\n${text}\n\`\`\``)
      await expect(page.getByRole('figure', { name: `Example: ${title}`, exact: true }).locator('pre'), `${href} ${src}`).toHaveText(text)
      total++
    }
  }
  expect(total).toBeGreaterThan(pages.length)
})

test('code that uses the library comes from an example file', async ({ request }) => {
  for (const { href } of pages) {
    const markdown = await (await request.get(`${href}.md`)).text()
    for (const { language, before } of fencesIn(markdown)) {
      if (!['ts', 'tsx', 'js', 'jsx'].includes(language)) continue
      // The API page's signatures are checked against the package's declarations
      // by scripts/check-reference.ts; Migrating's "before" code uses packages
      // that are not installed here.
      if (href === '/reference/api') continue
      if (href === '/guides/migrating' && before === 'Before:') continue
      expect(before, `a ${language} block on ${href}`).toMatch(/^\*\*Example: .+\*\* \(`examples\/.+`\)$/)
    }
  }
})
