import { createClient } from '@/lib/supabase/server'
import type { Category, Offer, ProductSummary, Review, Status } from '@/lib/types'

const PRODUCT_COLUMNS =
  'id, slug, name, brand, description, image_url, category_slug, category_name, avg_rating, review_count, recommend_pct, status, image_bg'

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
    .eq('status', 'approved')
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
        'id, user_id, rating, title, body, pros, cons, recommends, usage_time, created_at, status, profiles(display_name, username, avatar_url)',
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
      .select('id, rating, title, created_at, status, products(name, slug, image_url)')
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
      status: Status
      products: { name: string; slug: string; image_url: string | null } | null
    }[],
  }
}

export async function getAllProductSlugs(): Promise<{ slug: string; created_at: string }[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('products').select('slug, created_at').eq('status', 'approved').limit(5000)
  return data ?? []
}

// ------------------------------------------------------------ administração

export type AdminProduct = {
  id: string
  slug: string
  name: string
  brand: string | null
  description: string | null
  image_url: string | null
  image_bg: string | null
  created_at: string
  profiles: { display_name: string | null } | null
  categories: { name: string } | null
}

export type PhotoProduct = { id: string; name: string; brand: string | null; image_url: string | null; image_bg: string | null }

export type AdminReview = {
  id: string
  rating: number
  title: string
  body: string | null
  pros: string[]
  cons: string[]
  recommends: boolean
  created_at: string
  profiles: { display_name: string | null } | null
  products: { name: string; slug: string } | null
}

export type AdminReport = {
  id: string
  reason: string
  details: string | null
  created_at: string
  review_id: string | null
  product_id: string | null
  profiles: { display_name: string | null } | null
  reviews: { title: string; body: string | null; products: { slug: string; name: string } | null } | null
  products: { slug: string; name: string } | null
}

export type AdminOffer = {
  id: string
  store: string
  url: string
  price: number | null
  products: { name: string; slug: string } | null
}

export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase.rpc('is_admin')
  return data === true
}

export async function getAdminCounts() {
  const supabase = await createClient()
  const [p, r, d] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'aberta'),
  ])
  return { products: p.count ?? 0, reviews: r.count ?? 0, reports: d.count ?? 0 }
}

export async function getAdminData() {
  const supabase = await createClient()
  const [products, reviews, reports, offers, approved, photos] = await Promise.all([
    supabase
      .from('products')
      .select('id, slug, name, brand, description, image_url, image_bg, created_at, profiles(display_name), categories(name)')
      .eq('status', 'pending')
      .order('created_at'),
    supabase
      .from('reviews')
      .select('id, rating, title, body, pros, cons, recommends, created_at, profiles(display_name), products(name, slug)')
      .eq('status', 'pending')
      .order('created_at'),
    supabase
      .from('reports')
      .select(
        'id, reason, details, created_at, review_id, product_id, profiles(display_name), reviews(title, body, products(slug, name)), products(slug, name)',
      )
      .eq('status', 'aberta')
      .order('created_at'),
    supabase
      .from('offers')
      .select('id, store, url, price, products(name, slug)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('products').select('id, name, brand').eq('status', 'approved').order('name').limit(500),
    supabase
      .from('products')
      .select('id, name, brand, image_url, image_bg')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(60),
  ])
  return {
    products: (products.data ?? []) as unknown as AdminProduct[],
    reviews: (reviews.data ?? []) as unknown as AdminReview[],
    reports: (reports.data ?? []) as unknown as AdminReport[],
    offers: (offers.data ?? []) as unknown as AdminOffer[],
    approvedProducts: (approved.data ?? []) as { id: string; name: string; brand: string | null }[],
    photoProducts: (photos.data ?? []) as PhotoProduct[],
  }
}
