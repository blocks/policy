import type { MDXComponents } from 'mdx/types'
import Link from 'next/link'
import { type ComponentPropsWithoutRef, isValidElement, type ReactNode } from 'react'
import { DocsUrl, McpSetup } from './components/agent-setup'
import { CodeBlock } from './components/code-block'
import { Example } from './components/example'

/**
 * Internal links, including heading anchors, go through next/link. A native
 * hash link adds a history entry the App Router cannot restore, so Back
 * from a later page would keep the later page's content.
 */
function Anchor({ href = '', ...props }: ComponentPropsWithoutRef<'a'>) {
  if (href.startsWith('/') || href.startsWith('#')) {
    return <Link href={href} {...props} />
  }
  return <a href={href} {...props} />
}

/** A fenced code block, on the same highlighted panel as the examples. */
function Pre({ children, ...props }: ComponentPropsWithoutRef<'pre'>) {
  if (isValidElement<{ className?: string; children?: ReactNode }>(children) && typeof children.props.children === 'string') {
    const language = /language-(\S+)/.exec(children.props.className ?? '')?.[1]
    return <CodeBlock className="docs-code" code={children.props.children.replace(/\n$/, '')} language={language} />
  }
  return <pre {...props}>{children}</pre>
}

const components: MDXComponents = {
  a: Anchor,
  pre: Pre,
  DocsUrl,
  Example,
  McpSetup,
}

export function useMDXComponents(): MDXComponents {
  return components
}
