import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return {rules:[{userAgent:'*',allow:'/',disallow:['/workspace','/dashboard','/admin','/et/admin','/et/dashboard']}],
    sitemap:'https://invo-two-rouge.vercel.app/sitemap.xml'};
}
