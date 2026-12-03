import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { exampleFile } from '../components/home/content'
import { pages } from '../app/nav'

const exampleText = readFileSync(new URL(`../examples/${exampleFile}`, import.meta.url), 'utf8').trimEnd()

test('the home page renders and the nav reaches every page', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Blocks Policy')
  await expect(page.getByRole('heading', { level: 1, name: 'Blocks Policy' })).toBeVisible()
  // The example is the file under examples/, as the tests run it.
  await expect(page.getByRole('figure', { name: exampleFile }).locator('pre')).toHaveText(exampleText)

  // The header's Docs link enters the docs shell at the first page.
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Docs', exact: true }).click()
  await expect(page).toHaveURL(pages[0]?.href ?? '')
  await page.waitForLoadState('load')

  // The sidebar lists every nav page, in order, and each link opens it.
  const sidebar = page.getByRole('navigation', { name: 'Documentation' })
  await expect(sidebar.getByRole('link')).toHaveText(pages.map((item) => item.title))
  for (const { title, href } of pages) {
    await sidebar.getByRole('link', { name: title, exact: true }).click()
    await expect(page).toHaveURL(href)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page).toHaveTitle(`${title} · Blocks Policy`)
    await expect(sidebar.getByRole('link', { name: title, exact: true })).toHaveAttribute('aria-current', 'page')
  }

  // The Quickstart shows the same example through the example plugin.
  await page.goto('/getting-started/quickstart')
  await expect(page.getByRole('figure', { name: 'Example: A policy for posts' }).locator('pre')).toHaveText(exampleText)
})
