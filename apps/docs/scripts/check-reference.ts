// Fails unless the API page documents exactly what @blocks/policy exports:
// one `##` heading per export, naming it in code, with the export's published
// declaration (comments aside) as the first code block under it, and no
// heading for anything the package does not export. Run by `bun run check`
// after the package is built, so it reads the declarations consumers get.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Code, Heading, Root, RootContent } from 'mdast'
import { toString as textOf } from 'mdast-util-to-string'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

const pageFile = fileURLToPath(new URL('../app/(docs)/reference/api/page.mdx', import.meta.url))
const require = createRequire(import.meta.url)
const manifestFile = require.resolve('@blocks/policy/package.json')
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as { exports: { '.': { types: string } } }
const declarationsFile = path.join(path.dirname(manifestFile), manifest.exports['.'].types)

const failures: string[] = []
const fail = (message: string) => failures.push(message)

const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** A declaration as the page may show it: no comments, no `export` or `declare`, whitespace and semicolons ignored. */
const normalize = (text: string) =>
  withoutComments(text)
    .replace(/^\s*export\s+/, '')
    .replace(/^\s*declare\s+/, '')
    .replace(/[\s;]+/g, '')

// The exports, each with its declaration: one top-level statement of the
// declarations file per export. Anything exported another way fails, so a
// re-export can't slip past the check.
const declarations = new Map<string, string>()
{
  const lines = withoutComments(readFileSync(declarationsFile, 'utf8')).split('\n')
  let current: { name: string; lines: string[] } | undefined
  const close = () => {
    if (current) declarations.set(current.name, current.lines.join('\n').trim())
    current = undefined
  }
  for (const line of lines) {
    if (/^\S/.test(line) && !/^[})\]]/.test(line)) {
      close()
      if (!line.startsWith('export')) {
        if (/^(declare|interface|type|class|abstract|function|const|let|var|enum|namespace|import)\b/.test(line)) continue
        fail(`${declarationsFile}: unrecognized top-level line: ${line}`)
        continue
      }
      const match = /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|interface|type|function|const|let|var|enum)\s+([A-Za-z_$][\w$]*)/.exec(line)
      if (!match?.[1]) {
        fail(`${declarationsFile}: an export this check cannot read (${line.trim()}); teach scripts/check-reference.ts about it`)
        continue
      }
      if (declarations.has(match[1])) fail(`${declarationsFile}: ${match[1]} is declared twice`)
      current = { name: match[1], lines: [line] }
    } else {
      current?.lines.push(line)
    }
  }
  close()
}
if (declarations.size === 0) fail(`${declarationsFile} declares no exports`)

// Every value the package exports at runtime is declared.
const runtime = Object.keys(await import('@blocks/policy'))
for (const name of runtime) {
  if (!declarations.has(name)) fail(`@blocks/policy exports ${name} at runtime, but its declarations do not`)
}

/** The member names of a class or interface declaration, for headings below an export's own. */
const membersOf = (declaration: string) =>
  new Set(
    [...declaration.matchAll(/^\s+(?:(?:readonly|protected|private|public|static|abstract)\s+)*([A-Za-z_$][\w$]*)\??\s*[(:<]/gm)].map(
      (match) => match[1],
    ),
  )

/** The identifier a heading names: the start of its first child, when that is inline code. */
const namedBy = (heading: Heading) => {
  const first = heading.children[0]
  if (first?.type !== 'inlineCode') return undefined
  return /^[A-Za-z_$][\w$]*/.exec(first.value)?.[0] ?? first.value
}

const tree = unified().use(remarkParse).use(remarkMdx).parse(readFileSync(pageFile, 'utf8')) as Root
const page = path.relative(process.cwd(), pageFile)
const documented = new Map<string, number>()
let section: { name: string; children: RootContent[] } | undefined
const sections: { name: string; children: RootContent[] }[] = []

for (const node of tree.children) {
  if (node.type !== 'heading' || node.depth === 1) {
    section?.children.push(node)
    continue
  }
  const name = namedBy(node)
  const line = node.position?.start.line
  if (node.depth === 2) {
    section = undefined
    if (!name) {
      fail(`${page}:${line}: "## ${textOf(node)}" does not name an export; every ## heading on the API page names one export in code`)
      continue
    }
    if (!declarations.has(name)) {
      fail(`${page}:${line}: "## ${textOf(node)}" documents ${name}, which @blocks/policy does not export`)
      continue
    }
    documented.set(name, (documented.get(name) ?? 0) + 1)
    section = { name, children: [] }
    sections.push(section)
    continue
  }
  // A deeper heading in code names the export it is under, or one of its members.
  if (name && !declarations.has(name)) {
    const members = section ? membersOf(declarations.get(section.name) ?? '') : new Set<string>()
    if (!members.has(name)) {
      fail(`${page}:${line}: "${'#'.repeat(node.depth)} ${textOf(node)}" names ${name}, which is not an export${section ? ` or a member of ${section.name}` : ''}`)
    }
  }
  section?.children.push(node)
}

for (const name of declarations.keys()) {
  const count = documented.get(name) ?? 0
  if (count === 0) fail(`${page}: ${name} is exported but has no "## \`${name}\`" heading`)
  if (count > 1) fail(`${page}: ${name} has ${count} ## headings; give it one`)
}

for (const { name, children } of sections) {
  const signature = children.find((node): node is Code => node.type === 'code')
  const expected = declarations.get(name) ?? ''
  const shown = withoutComments(expected).replace(/^export\s+(declare\s+)?/, '').replace(/;$/gm, '').replace(/^ {4}/gm, '  ').replace(/^\s*\n/gm, '')
  if (!signature) {
    fail(`${page}: ## \`${name}\` has no signature. Add its declaration as a ts code block:\n${shown}`)
  } else if (signature.lang !== 'ts' || normalize(signature.value) !== normalize(expected)) {
    fail(`${page}:${signature.position?.start.line}: the signature under ## \`${name}\` is not the published declaration. It should read:\n${shown}`)
  }
}

if (failures.length > 0) {
  console.error(`check-reference: the API page does not match ${path.relative(process.cwd(), declarationsFile)}\n`)
  for (const failure of failures) console.error(`- ${failure}\n`)
  process.exit(1)
}
console.log(`check-reference: the API page documents all ${declarations.size} exports of @blocks/policy (${[...declarations.keys()].join(', ')}), each with its published signature`)
