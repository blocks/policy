import { CodeBlock } from './code-block'
import { languageOfFile } from './highlight'

export interface ExampleProps {
  /** Path under apps/docs/examples. remark-example reads it. */
  src: string
  /** A caption for the example. Defaults to its path. */
  title?: string
  /** The example file's text. Set by remark-example from `src`. */
  source?: string
}

/**
 * The code of one file under apps/docs/examples, highlighted, with its path
 * and a copy button. In MDX write `<Example src="quickstart/post-policy.ts" />`.
 */
export function Example({ src, title, source }: ExampleProps) {
  return (
    <CodeBlock
      className="docs-code"
      code={source ?? ''}
      language={languageOfFile(src)}
      title={src}
      label={`Example: ${title ?? src}`}
    />
  )
}
