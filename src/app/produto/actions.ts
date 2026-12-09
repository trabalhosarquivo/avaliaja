'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/slug'

const enc = encodeURIComponent

function lines(value: FormDataEntryValue | null): string[] {
  return String(value ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10)
}

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (m) => '\\' + m)
}

// ---------------------------------------------------------------- avaliação

export async function submitReview(formData: FormData) {
  const slug = String(formData.get('slug') ?? '')
  const productId = String(formData.get('product_id') ?? '')
  const back = `/produto/${slug}`

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/entrar?erro=' + enc('Entre para avaliar.'))

  const rating = Number(formData.get('rating'))
  const title = String(formData.get('title') ?? '').trim()
  if (!(rating >= 1 && rating <= 5) || title.length < 3) {
    redirect(`${back}?erro=${enc('Escolha uma nota e escreva um título.')}#avaliar`)
  }

  const { data: inserted, error } = await supabase.from('reviews').insert({
    product_id: productId,
    user_id: auth.user.id,
    rating,
    title,
    body: String(formData.get('body') ?? '').trim() || null,
    pros: lines(formData.get('pros')),
    cons: lines(formData.get('cons')),
    recommends: formData.get('recommends') === 'sim',
    usage_time: String(formData.get('usage_time') ?? '').trim() || null,
  }).select('status').single()

  if (error) {
    const msg = error.code === '23505' ? 'Você já avaliou este produto.' : 'Não foi possível salvar sua avaliação.'
    redirect(`${back}?erro=${enc(msg)}#avaliar`)
  }

  revalidatePath(back)
  revalidatePath('/')
  redirect(`${back}?ok=${inserted?.status === 'pending' ? 'pendente' : '1'}#avaliacoes`)
}

export async function deleteReview(formData: FormData) {
  const slug = String(formData.get('slug') ?? '')
  const reviewId = String(formData.get('review_id') ?? '')
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/entrar')
  // a regra de segurança do banco garante que só a própria pessoa apaga
  await supabase.from('reviews').delete().eq('id', reviewId).eq('user_id', auth.user.id)
  revalidatePath(`/produto/${slug}`)
  revalidatePath('/')
  redirect(`/produto/${slug}?apagada=1#avaliacoes`)
}

// ------------------------------------------------------------------ produto

export async function createProduct(formData: FormData) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/entrar?erro=' + enc('Entre para cadastrar um produto.'))

  const name = String(formData.get('name') ?? '').trim()
  const brand = String(formData.get('brand') ?? '').trim() || null
  const model = String(formData.get('model') ?? '').trim() || null
  const description = String(formData.get('description') ?? '').trim() || null
  const categorySlug = String(formData.get('category') ?? '')
  const fail = (msg: string) => redirect(`/produto/novo?erro=${enc(msg)}&nome=${enc(name)}`)

  if (name.length < 3 || name.length > 120) fail('O nome precisa ter entre 3 e 120 caracteres.')
  if (brand && brand.length > 60) fail('A marca está muito longa.')
  if (description && description.length > 1000) fail('A descrição está muito longa (máximo 1000 caracteres).')

  const { data: category } = await supabase.from('categories').select('id').eq('slug', categorySlug).maybeSingle()
  if (!category) fail('Escolha uma categoria.')

  // 1) já existe? (mesmo nome + marca) → leva a pessoa até o produto existente
  const { data: sameName } = await supabase
    .from('products')
    .select('slug, brand')
    .ilike('name', escapeLike(name))
  const existing = (sameName ?? []).find((p) => (p.brand ?? '').toLowerCase() === (brand ?? '').toLowerCase())
  if (existing) redirect(`/produto/${existing.slug}?existe=1`)

  // 2) foto (opcional)
  let imageUrl: string | null = null
  const bgRaw = String(formData.get('image_bg') ?? '')
  const imageBg = /^#[0-9a-f]{6}$/i.test(bgRaw) ? bgRaw.toLowerCase() : null
  const file = formData.get('image')
  if (file instanceof File && file.size > 0) {
    const allowed: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
    const ext = allowed[file.type]
    if (!ext) fail('Esse tipo de foto não é aceito. Use uma foto em JPG, PNG ou WebP.')
    if (file.size > 4 * 1024 * 1024) fail('Não foi possível reduzir a foto. Tente enviar outra imagem.')
    const path = `${auth.user.id}/${crypto.randomUUID()}.${ext}`
    const { error: upErr } = await supabase.storage.from('product-images').upload(path, file, {
      contentType: file.type,
      cacheControl: '31536000',
    })
    if (upErr) fail('Não foi possível enviar a foto. Tente outra imagem.')
    imageUrl = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
  }

  // 3) endereço (slug) único
  const base = slugify([brand, name, model].filter(Boolean).join(' ')) || 'produto'
  let slug = base
  const { data: taken } = await supabase.from('products').select('id').eq('slug', slug).maybeSingle()
  if (taken) slug = `${base}-${crypto.randomUUID().slice(0, 4)}`

  const { error } = await supabase.from('products').insert({
    slug,
    name,
    brand,
    model,
    description,
    image_url: imageUrl,
    image_bg: imageUrl ? imageBg : null,
    category_id: category!.id,
    created_by: auth.user.id,
  })
  if (error) {
    if (error.code === '23505') fail('Esse produto já foi cadastrado (pode estar aguardando aprovação). Use a busca para procurá-lo.')
    fail('Não foi possível cadastrar o produto agora. Tente de novo.')
  }

  revalidatePath('/')
  redirect(`/produto/${slug}?novo=1#avaliar`)
}

// ---------------------------------------------------------------- denúncia

export async function reportContent(formData: FormData) {
  const slug = String(formData.get('slug') ?? '')
  const reviewId = String(formData.get('review_id') ?? '') || null
  const productId = String(formData.get('product_id') ?? '') || null
  const reason = String(formData.get('reason') ?? '').slice(0, 60)
  const details = String(formData.get('details') ?? '').trim().slice(0, 1000) || null

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/entrar?erro=' + enc('Entre para denunciar.'))
  if (!reason || (!reviewId && !productId)) redirect(`/produto/${slug}`)

  await supabase.from('reports').insert({
    reporter_id: auth.user.id,
    review_id: reviewId,
    product_id: reviewId ? null : productId,
    reason,
    details,
  })
  redirect(`/produto/${slug}?denunciado=1`)
}
