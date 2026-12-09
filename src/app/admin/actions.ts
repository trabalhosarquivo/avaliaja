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
