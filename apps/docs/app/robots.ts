import type { MetadataRoute } from 'next'
import { markdownHandlerPath } from '../agents/routes'
import { absoluteUrl } from '../site'

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: [`${markdownHandlerPath}/`] }], sitemap: absoluteUrl('/sitemap.xml') }
}
