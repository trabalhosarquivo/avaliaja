'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

const enc = encodeURIComponent
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Toda ação confere se quem pediu é administrador (e o banco confere de novo).
async function adminClient() {
  const supabase = await createClient()
  const { data } = await supabase.rpc('is_admin')
  if (data !== true) redirect('/')
  return supabase
}

function done(msg?: string, anchor = ''): never {
  revalidatePath('/', 'layout')
  redirect(`/admin${msg ? `?aviso=${enc(msg)}` : ''}${anchor}`)
}

function fail(msg: string, anchor = ''): never {
  redirect(`/admin?erro=${enc(msg)}${anchor}`)
}

function id(formData: FormData, key = 'id') {
  const v = String(formData.get(key) ?? '')
  if (!UUID.test(v)) fail('Pedido inválido.')
  return v
}

export async function setProductStatus(formData: FormData) {
  const supabase = await adminClient()
  const status = String(formData.get('status'))
  if (status !== 'approved' && status !== 'rejected') fail('Pedido inválido.')
  const { error } = await supabase.from('products').update({ status }).eq('id', id(formData))
  if (error) fail('Não foi possível atualizar o produto.')
  done(status === 'approved' ? 'Produto aprovado.' : 'Produto rejeitado.')
}

export async function setReviewStatus(formData: FormData) {
  const supabase = await adminClient()
  const status = String(formData.get('status'))
  if (status !== 'approved' && status !== 'rejected') fail('Pedido inválido.')
  const { error } = await supabase.from('reviews').update({ status }).eq('id', id(formData))
  if (error) fail('Não foi possível atualizar a avaliação.')
  done(status === 'approved' ? 'Avaliação aprovada. A pessoa agora publica direto.' : 'Avaliação rejeitada.')
}

export async function resolveReport(formData: FormData) {
  const supabase = await adminClient()
  const { error } = await supabase.from('reports').update({ status: 'resolvida' }).eq('id', id(formData))
  if (error) fail('Não foi possível atualizar a denúncia.', '#denuncias')
  done('Denúncia marcada como resolvida.', '#denuncias')
}

// Remove o conteúdo denunciado (a denúncia some junto, por causa da regra do banco).
export async function removeReportedContent(formData: FormData) {
  const supabase = await adminClient()
  const kind = String(formData.get('kind'))
  const target = id(formData, 'target_id')
  if (kind === 'review') {
    const { error } = await supabase.from('reviews').delete().eq('id', target)
    if (error) fail('Não foi possível remover a avaliação.', '#denuncias')
  } else if (kind === 'product') {
    const { error } = await supabase.from('products').delete().eq('id', target)
    if (error) fail('Não foi possível remover o produto.', '#denuncias')
  } else {
    fail('Pedido inválido.', '#denuncias')
  }
  done('Conteúdo removido.', '#denuncias')
}

export async function addOffer(formData: FormData) {
  const supabase = await adminClient()
  const productId = id(formData, 'product_id')
  const store = String(formData.get('store') ?? '').trim()
  const url = String(formData.get('url') ?? '').trim()
  const rawPrice = String(formData.get('price') ?? '').trim().replace(/\./g, '').replace(',', '.')
  const price = rawPrice === '' ? null : Number(rawPrice)

  if (store.length < 2 || store.length > 40) fail('Informe o nome da loja.', '#links')
  if (!/^https?:\/\/\S+$/i.test(url)) fail('O link precisa começar com http:// ou https://', '#links')
  if (price !== null && (!Number.isFinite(price) || price < 0)) fail('Preço inválido.', '#links')

  const { error } = await supabase.from('offers').insert({ product_id: productId, store, url, price })
  if (error) fail('Não foi possível salvar o link.', '#links')
  done('Link de compra cadastrado.', '#links')
}

export async function deleteOffer(formData: FormData) {
  const supabase = await adminClient()
  const { error } = await supabase.from('offers').delete().eq('id', id(formData))
  if (error) fail('Não foi possível apagar o link.', '#links')
  done('Link apagado.', '#links')
}

// ------------------------------------------------------------------- fotos

function photoAnchor(formData: FormData) {
  return formData.get('from') === 'produtos' ? '#produtos' : '#fotos'
}

export async function replaceProductPhoto(formData: FormData) {
  const supabase = await adminClient()
  const anchor = photoAnchor(formData)
  const productId = id(formData, 'product_id')
  const file = formData.get('image')
  if (!(file instanceof File) || file.size === 0) fail('Escolha uma foto.', anchor)

  const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  const ext = types[file.type]
  if (!ext) fail('Esse tipo de foto não é aceito. Use JPG, PNG ou WebP.', anchor)
  if (file.size > 4 * 1024 * 1024) fail('A foto ficou grande demais. Tente outra.', anchor)

  const bgRaw = String(formData.get('image_bg') ?? '')
  const bg = /^#[0-9a-f]{6}$/i.test(bgRaw) ? bgRaw.toLowerCase() : null

  const { data: auth } = await supabase.auth.getUser()
  const path = `${auth.user!.id}/${crypto.randomUUID()}.${ext}`
  const { error: upErr } = await supabase.storage
    .from('product-images')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (upErr) fail('Não foi possível enviar a foto.', anchor)
  const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl

  const { error } = await supabase.from('products').update({ image_url: url, image_bg: bg }).eq('id', productId)
  if (error) fail('Não foi possível salvar a foto.', anchor)
  done('Foto atualizada.', anchor)
}

export async function removeProductPhoto(formData: FormData) {
  const supabase = await adminClient()
  const anchor = photoAnchor(formData)
  const { error } = await supabase
    .from('products')
    .update({ image_url: null, image_bg: null })
    .eq('id', id(formData, 'product_id'))
  if (error) fail('Não foi possível remover a foto.', anchor)
  done('Foto removida.', anchor)
}
