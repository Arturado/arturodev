import type { MetadataRoute } from 'next';
import { getConfig, siteOrigin } from '@/data/config';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = siteOrigin(await getConfig());
  return {
    rules: {
      userAgent: '*',
      ...(origin ? { allow: '/', disallow: ['/admin', '/api/'] } : { disallow: '/' }),
    },
    ...(origin ? { sitemap: `${origin}/sitemap.xml` } : {}),
  };
}
