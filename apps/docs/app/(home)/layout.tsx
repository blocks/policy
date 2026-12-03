import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { siteDescription, siteTitle, siteUrl } from '../../site'
import '@blocks/design-system/styles.css'
import '@blocks/design-system/fonts/geist.css'
import './home.css'

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: siteTitle,
  description: siteDescription,
}

export const viewport: Viewport = { themeColor: '#fcfcfd' }

/**
 * The landing page's own root layout: full width, in the light theme and
 * Geist, without the docs sidebar or pager. Moving between root layouts
 * reloads the page, so none of this reaches the docs.
 */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="home" data-ds-theme="light">
      <body>{children}</body>
    </html>
  )
}
