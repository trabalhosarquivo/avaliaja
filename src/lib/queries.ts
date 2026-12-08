import { createClient } from '@/lib/supabase/server'
import type { Category, Offer, ProductSummary, Review } from '@/lib/types'

const PRODUCT_COLUMNS =
  'id, slug, name, brand, description, image_url, category_slug, category_name, avg_rating, review_count, recommend_pct'

function normalize(p: ProductSummary): ProductSummary {
  return {
    ...p,
    avg_rating: Number(p.avg_rating),
    review_count: Number(p.review_count),
    recommend_pct: p.recommend_pct === null ? null : Number(p.recommend_pct),
  }
}

export async function getTopProducts(limit = 6): Promise<ProductSummary[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('products_with_stats')
    .select(PRODUCT_COLUMNS)
    .order('review_count', { ascending: false })
    .order('avg_rating', { ascending: false })
    .limit(limit)
  return (data ?? []).map(normalize)
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('categories').select('id, slug, name, icon').order('name')
  return data ?? []
}

export async function getRecentReviews(limit = 4) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('reviews')
    .select(
      'id, rating, title, created_at, profiles(display_name, username, avatar_url), products(name, slug, image_url)',
    )
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as unknown as {
    id: string
    rating: number
    title: string
    created_at: string
    profiles: { display_name: string | null; username: string | null; avatar_url: string | null } | null
    products: { name: string; slug: string; image_url: string | null } | null
  }[]
}

export async function searchProducts(term: string, categorySlug?: string): Promise<ProductSummary[]> {
  const supabase = await createClient()
  let query = supabase.from('products_with_stats').select(PRODUCT_COLUMNS)
  const clean = term.replace(/[%,()]/g, ' ').trim()
  if (clean) query = query.or(`name.ilike.%${clean}%,brand.ilike.%${clean}%`)
  if (categorySlug) query = query.eq('category_slug', categorySlug)
  const { data } = await query.order('review_count', { ascending: false }).limit(48)
  return (data ?? []).map(normalize)
}

export async function getProductBySlug(slug: string) {
  const supabase = await createClient()
  const { data: product } = await supabase
    .from('products_with_stats')
    .select(PRODUCT_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()
  if (!product) return null

  const [{ data: offers }, { data: reviews }] = await Promise.all([
    supabase
      .from('offers')
      .select('id, store, url, price')
      .eq('product_id', product.id)
      .order('price', { ascending: true, nullsFirst: false }),
    supabase
      .from('reviews')
      .select(
        'id, user_id, rating, title, body, pros, cons, recommends, usage_time, created_at, profiles(display_name, username, avatar_url)',
      )
      .eq('product_id', product.id)
      .order('created_at', { ascending: false }),
  ])

  return {
    product: normalize(product as ProductSummary),
    offers: (offers ?? []) as Offer[],
    reviews: (reviews ?? []) as unknown as Review[],
  }
}

export async function getProfilePage(id: string) {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, username, bio, created_at')
    .eq('id', id)
    .maybeSingle()
  if (!profile) return null

  const [{ data: products }, { data: reviews }] = await Promise.all([
    supabase
      .from('products_with_stats')
      .select(PRODUCT_COLUMNS)
      .eq('created_by', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('id, rating, title, created_at, products(name, slug, image_url)')
      .eq('user_id', id)
      .order('created_at', { ascending: false }),
  ])

  return {
    profile,
    products: ((products ?? []) as ProductSummary[]).map(normalize),
    reviews: (reviews ?? []) as unknown as {
      id: string
      rating: number
      title: string
      created_at: string
      products: { name: string; slug: string; image_url: string | null } | null
    }[],
  }
}

export async function getAllProductSlugs(): Promise<{ slug: string; created_at: string }[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('products').select('slug, created_at').limit(5000)
  return data ?? []
}
