import {
  AppLayoutContent,
  AppLayoutMain,
  AppLayoutProvider,
  AppLayoutRoot,
  AppLayoutSidebar,
  AppLayoutTopBar,
  SidebarToggle,
} from '@blocks/design-system'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { BlocksLogo } from '../../components/blocks-logo'
import { Pager } from '../../components/pager'
import { SiteNav } from '../../components/site-nav'
import { SourceLink } from '../../components/source-link'
import { siteDescription, siteTitle, siteUrl } from '../../site'
import '@blocks/design-system/styles.css'
import '../globals.css'

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: siteTitle, template: `%s · ${siteTitle}` },
  description: siteDescription,
}

// The docs shell is the design system's AppLayout. The page scrolls as a
// whole (docs-shell), so anchors and Back restore the reader's place.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <AppLayoutProvider>
          <AppLayoutRoot dangerouslySetClassName="docs-shell">
            <AppLayoutTopBar dangerouslySetClassName="docs-topbar">
              <SidebarToggle aria-label="Menu" />
              <Link className="site-title" href="/">
                <BlocksLogo size={28} />
                {siteTitle}
              </Link>
              <SourceLink />
            </AppLayoutTopBar>
            <AppLayoutContent dangerouslySetClassName="docs-content">
              <AppLayoutSidebar dangerouslySetClassName="docs-sidebar">
                <SiteNav />
              </AppLayoutSidebar>
              <AppLayoutMain id="main" tabIndex={-1} dangerouslySetClassName="docs-main">
                <div className="docs-article">
                  {children}
                  <Pager />
                </div>
              </AppLayoutMain>
            </AppLayoutContent>
          </AppLayoutRoot>
        </AppLayoutProvider>
      </body>
    </html>
  )
}
