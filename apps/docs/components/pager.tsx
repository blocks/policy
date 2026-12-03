'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { pages } from '../app/nav'

/** Previous and next links, in nav order. */
export function Pager() {
  const pathname = usePathname()
  const index = pages.findIndex((page) => page.href === pathname)
  if (index === -1) return null
  const previous = pages[index - 1]
  const next = pages[index + 1]
  if (!previous && !next) return null

  return (
    <nav className="pager" aria-label="Previous and next">
      {previous && (
        <Link href={previous.href} rel="prev">
          <span>Previous</span> {previous.title}
        </Link>
      )}
      {next && (
        <Link href={next.href} rel="next">
          <span>Next</span> {next.title}
        </Link>
      )}
    </nav>
  )
}
