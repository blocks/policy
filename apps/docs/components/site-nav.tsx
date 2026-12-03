'use client'

import { NavList, useAppLayout } from '@blocks/design-system'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { nav } from '../app/nav'

/** The docs sidebar, a NavList inside the AppLayout sidebar. */
export function SiteNav() {
  const pathname = usePathname()
  const { isDrawer, isSidebarOpen, setSidebarOpen } = useAppLayout()

  // Following a link in the phone drawer closes it and puts focus on the new page.
  const lastPathname = useRef(pathname)
  useEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname
    if (isDrawer && isSidebarOpen) {
      setSidebarOpen(false)
      document.getElementById('main')?.focus()
    }
  }, [pathname, isDrawer, isSidebarOpen, setSidebarOpen])

  return (
    <NavList aria-label="Documentation">
      {nav.map((section) => (
        <NavList.Section key={section.title} title={section.title}>
          {section.items?.map((item) => (
            <NavList.Item key={item.href} as={Link} href={item.href} active={item.href === pathname}>
              {item.title}
            </NavList.Item>
          ))}
          {section.groups?.map((group) => (
            <NavList.Group key={group.title} title={group.title}>
              {group.items.map((item) => (
                <NavList.Item key={item.href} as={Link} href={item.href} active={item.href === pathname}>
                  {item.title}
                </NavList.Item>
              ))}
            </NavList.Group>
          ))}
        </NavList.Section>
      ))}
    </NavList>
  )
}
