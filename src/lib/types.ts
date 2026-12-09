export type Status = 'pending' | 'approved' | 'rejected'

export type ProductSummary = {
  id: string
  slug: string
  name: string
  brand: string | null
  description: string | null
  image_url: string | null
  category_slug: string | null
  category_name: string | null
  avg_rating: number
  review_count: number
  recommend_pct: number | null
  status: Status
  image_bg: string | null
}

export type Category = {
  id: number
  slug: string
  name: string
  icon: string | null
}

export type Offer = {
  id: string
  store: string
  url: string
  price: number | null
}

export type Review = {
  id: string
  user_id: string
  rating: number
  title: string
  body: string | null
  pros: string[]
  cons: string[]
  recommends: boolean
  usage_time: string | null
  created_at: string
  status: Status
  profiles: { display_name: string | null; username: string | null; avatar_url: string | null } | null
}
