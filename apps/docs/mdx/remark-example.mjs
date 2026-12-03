// Adapted from johno/june@d22e27b3 apps/www/mdx/remark-example.mjs, by way of
// blocks/design-system@6636d3f apps/docs/mdx/remark-example.mjs.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { visit } from 'unist-util-visit'

const examplesDir = fileURLToPath(new URL('../examples/', import.meta.url))

/**
 * Rewrites `<Example src="quickstart/post-policy.ts" />` so the code a page
 * shows is the text of one file under apps/docs/examples: the file's text
 * becomes the element's `source`. The same file is typechecked with the docs
 * and run by the `bun test` file beside it, so the code on the page is code
 * that works. Examples are shown, never imported into the page.
 */
export default function remarkExample() {
  return (tree, file) => {
    visit(tree, 'mdxJsxFlowElement', (node) => {
      if (node.name !== 'Example') return
      const src = node.attributes.find((attribute) => attribute.name === 'src')?.value
      if (typeof src !== 'string' || !src) {
        file.fail('<Example> needs a string `src` under examples/, e.g. src="quickstart/post-policy.ts"', node)
      }
      const filePath = path.resolve(examplesDir, src)
      if (!filePath.startsWith(examplesDir)) file.fail(`<Example src="${src}"> is not under examples/`, node)
      const source = readFileSync(filePath, 'utf8').trimEnd()
      node.attributes = [...node.attributes, { type: 'mdxJsxAttribute', name: 'source', value: source }]
    })
  }
}
