import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { getAllProductSlugs } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/busca`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE_URL}/termos`, priority: 0.2 },
    { url: `${SITE_URL}/privacidade`, priority: 0.2 },
  ]
  if (!isSupabaseConfigured()) return entries
  try {
    const products = await getAllProductSlugs()
    for (const p of products) {
      entries.push({
        url: `${SITE_URL}/produto/${p.slug}`,
        lastModified: new Date(p.created_at),
        changeFrequency: 'weekly',
        priority: 0.8,
      })
    }
  } catch {
    // se o banco estiver fora do ar, devolve só as páginas fixas
  }
  return entries
}
