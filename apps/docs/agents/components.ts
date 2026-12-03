import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { RootContent } from 'mdast'
import { absoluteUrl } from '../site'
import { mcpSetups } from './setup'

/** The parts of an MDX JSX element this module reads. */
export interface JsxElement {
  type: 'mdxJsxFlowElement' | 'mdxJsxTextElement'
  name: string | null
  attributes: { type: string; name?: string; value?: unknown }[]
  children: RootContent[]
}

// Read at request time by the MCP server as well as at build time, so the
// path comes from the working directory, which is apps/docs for both.
const examplesDir = path.join(process.cwd(), 'examples')

/** A file under apps/docs/examples, as <Example> shows it. */
export function exampleSource(src: string): string {
  const file = path.resolve(examplesDir, src)
  if (!file.startsWith(examplesDir + path.sep)) throw new Error(`${src} is not under examples/`)
  return readFileSync(/*turbopackIgnore: true*/ file, 'utf8').trimEnd()
}

function stringAttribute(node: JsxElement, name: string): string | undefined {
  const value = node.attributes.find((attribute) => attribute.type === 'mdxJsxAttribute' && attribute.name === name)?.value
  if (value === undefined) return undefined
  if (typeof value !== 'string') throw new Error(`<${node.name} ${name}={…}> needs a string, which has a Markdown form`)
  return value
}

function requiredAttribute(node: JsxElement, name: string): string {
  const value = stringAttribute(node, name)
  if (!value) throw new Error(`<${node.name}> needs a string \`${name}\``)
  return value
}

const languages: Record<string, string> = { '.tsx': 'tsx', '.ts': 'ts', '.mjs': 'js', '.js': 'js', '.sh': 'sh', '.json': 'json' }

/** A fenced code block that no run of backticks in the code can close. */
function fenced(code: string, file: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map(([run]) => run.length))
  const fence = '`'.repeat(longest + 1)
  return `${fence}${languages[path.extname(file)] ?? ''}\n${code}\n${fence}`
}

/** Inline code that may contain backticks. */
function code(text: string): string {
  return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``
}

/**
 * The Markdown for one of a docs page's JSX elements. Each component the docs
 * MDX uses has a Markdown form here; an unknown one fails the build, so a new
 * component can't silently vanish from the Markdown representation.
 */
export function jsxMarkdown(node: JsxElement, _link: (href: string) => string): string {
  switch (node.name) {
    case 'Example': {
      const src = requiredAttribute(node, 'src')
      const title = stringAttribute(node, 'title')
      return `**Example: ${title ?? src}** (${code(`examples/${src}`)})\n\n${fenced(exampleSource(src), src)}`
    }
    case 'DocsUrl': {
      const url = absoluteUrl(requiredAttribute(node, 'path'))
      return `[${url}](${url})`
    }
    case 'McpSetup':
      return mcpSetups()
        .map(({ client, file, language, code: text }) => `${client}${file ? `, in ${code(file)}` : ''}:\n\n\`\`\`${language}\n${text}\n\`\`\``)
        .join('\n\n')
    default:
      throw new Error(`<${node.name}> has no Markdown form. Add one in apps/docs/agents/components.ts.`)
  }
}
