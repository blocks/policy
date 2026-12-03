'use client'

import { Check, Copy } from 'lucide-react'
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import './copy-button.css'

type CopyState = 'idle' | 'copied' | 'manual'

const messages: Record<CopyState, string> = {
  idle: '',
  copied: 'Copied',
  manual: 'Press Ctrl+C or ⌘C to copy the selected text',
}

/**
 * Copies `value` and announces the result. When the clipboard refuses, it
 * selects the displayed text so the reader can copy it by hand: the element
 * `selects` names, or else the code in the button's figure.
 */
export function CopyButton({
  value,
  label,
  selects,
  className,
  children,
}: {
  value: string
  label: string
  selects?: string
  className?: string
  children?: ReactNode
}) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
      timer.current = setTimeout(() => setState('idle'), 2500)
    } catch {
      const text = selects ? document.getElementById(selects) : button.closest('figure')?.querySelector('code')
      const selection = window.getSelection()
      if (text && selection) selection.selectAllChildren(text)
      setState('manual')
      timer.current = setTimeout(() => setState('idle'), 6000)
    }
  }

  return (
    <span className={className ? `copy-wrap ${className}` : 'copy-wrap'}>
      <button type="button" onClick={copy} className="copy-button" aria-label={label} title={label}>
        {children}
        {state === 'copied' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
      </button>
      <span className={state === 'idle' ? 'copy-state empty' : 'copy-state'} role="status">
        {messages[state]}
      </span>
    </span>
  )
}
