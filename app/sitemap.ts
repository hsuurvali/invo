import type { MetadataRoute } from 'next';
import { allPaths } from '@/lib/content';
import { platformPaths, url } from '@/lib/agents';
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = platformPaths.filter(x=>!['dashboard','admin','login'].includes(x));
  return [...new Set([...paths.flatMap(x=>[url(false,x),url(true,x)]),...allPaths.map(x=>'/'+x)])]
    .map(path=>({url:'https://invo-two-rouge.vercel.app'+path}));
}
