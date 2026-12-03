import { createCssVariablesTheme, createHighlighterCore, type HighlighterCore, type ThemedToken } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

/**
 * Colors come from CSS variables (`--code-token-keyword`, …), which
 * code-block.module.css sets from the design tokens.
 */
const theme = createCssVariablesTheme({ name: 'blocks', variablePrefix: '--code-', fontStyle: false })

/** The languages the docs use, by every name a fence or file extension gives them. */
const grammars = {
  tsx: () => import('shiki/langs/tsx.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  shellscript: () => import('shiki/langs/shellscript.mjs'),
  json: () => import('shiki/langs/json.mjs'),
}

type Grammar = keyof typeof grammars

const aliases: Record<string, Grammar> = {
  tsx: 'tsx',
  jsx: 'tsx',
  ts: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  javascript: 'javascript',
  sh: 'shellscript',
  bash: 'shellscript',
  shell: 'shellscript',
  json: 'json',
}

let highlighter: Promise<HighlighterCore> | undefined

/**
 * The code as lines of colored tokens, at build time on the server. A
 * language the docs don't load (or `text`) comes back as uncolored lines.
 */
export async function highlight(code: string, language?: string): Promise<ThemedToken[][]> {
  const grammar = language ? aliases[language.toLowerCase()] : undefined
  if (!grammar) return code.split('\n').map((line) => [{ content: line, offset: 0 }])
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: Object.values(grammars).map((load) => load()),
    engine: createJavaScriptRegexEngine(),
  })
  return (await highlighter).codeToTokens(code, { lang: grammar, theme: 'blocks' }).tokens
}

/** The language a file is written in, from its extension. */
export const languageOfFile = (file: string) => file.split('.').pop()
