'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

function enc(msg: string) {
  return encodeURIComponent(msg)
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
  })
  if (error) redirect(`/entrar?erro=${enc('E-mail ou senha incorretos.')}`)
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signUp(formData: FormData) {
  const supabase = await createClient()
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  if (formData.get('terms') !== 'on') {
    redirect(`/entrar?modo=cadastro&erro=${enc('Aceite os Termos de Uso e a Política de Privacidade para criar a conta.')}`)
  }
  if (password.length < 6) {
    redirect(`/entrar?modo=cadastro&erro=${enc('A senha precisa ter pelo menos 6 caracteres.')}`)
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: name } },
  })
  if (error) redirect(`/entrar?modo=cadastro&erro=${enc('Não foi possível criar a conta: ' + error.message)}`)
  if (!data.session) {
    redirect(`/entrar?aviso=${enc('Conta criada! Confirme seu e-mail (veja a caixa de entrada) e depois entre.')}`)
  }
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
