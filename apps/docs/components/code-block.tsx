import { CodeXml } from 'lucide-react'
import { CopyButton } from './copy-button'
import styles from './code-block.module.css'
import { highlight } from './highlight'

export interface CodeBlockProps {
  /** The code, exactly as it is shown and copied. */
  code: string
  /** A fence language or file extension: `tsx`, `ts`, `sh`, `css`, … Anything else is plain text. */
  language?: string
  /** The bar's label, such as a file name. Defaults to the language. */
  title?: string
  /** The figure's accessible name. Defaults to the title. */
  label?: string
  /** The copy button's accessible name. Defaults to “Copy” and the title, or “Copy code”. */
  copyLabel?: string
  className?: string
}

/** A token's class, from the CSS variable Shiki names for its color; none for plain text. */
function tokenClass(color?: string) {
  const kind = color && /--code-token-([\w-]+)/.exec(color)?.[1]
  return kind ? styles[kind] : undefined
}

/**
 * Code on the dark panel the landing page uses: a bar with its file name and
 * a copy button, then the code, highlighted at build time. Every code sample
 * in the docs is one of these.
 */
export async function CodeBlock({ code, language, title, label, copyLabel, className }: CodeBlockProps) {
  const lines = await highlight(code, language)
  const heading = title ?? language ?? 'Code'
  return (
    <figure className={className ? `${styles.block} ${className}` : styles.block} aria-label={label ?? heading}>
      <figcaption className={styles.bar}>
        <span className={styles.title}>
          <CodeXml size={17} aria-hidden />
          {heading}
        </span>
        <CopyButton className={styles.copy} label={copyLabel ?? (title ? `Copy ${title}` : 'Copy code')} value={code} />
      </figcaption>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: long lines scroll sideways, so the keyboard must reach them */}
      <pre className={styles.pre} tabIndex={0}>
        <code>
          {lines.map((tokens, line) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: lines of fixed, build-time text
            <span key={line}>
              {tokens.map((token, i) => {
                const className = tokenClass(token.color)
                return className ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: tokens of fixed, build-time text
                  <span key={i} className={className}>
                    {token.content}
                  </span>
                ) : (
                  token.content
                )
              })}
              {line < lines.length - 1 && '\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}
