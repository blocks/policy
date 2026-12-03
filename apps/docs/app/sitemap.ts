import type { MetadataRoute } from 'next'
import { absoluteUrl } from '../site'
import { pages } from './nav'

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: absoluteUrl('/') }, ...pages.map((page) => ({ url: absoluteUrl(page.href) }))]
}
