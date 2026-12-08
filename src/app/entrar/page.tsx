import type { Metadata } from 'next'
import Link from 'next/link'
import { signIn, signUp } from '@/app/auth/actions'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import SetupNotice from '@/components/SetupNotice'

export const metadata: Metadata = { title: 'Entrar' }

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string; erro?: string; aviso?: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  const { modo, erro, aviso } = await searchParams
  const cadastro = modo === 'cadastro'
  const input =
    'w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none'

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h1 className="text-2xl font-bold mb-1">{cadastro ? 'Criar conta' : 'Entrar'}</h1>
        <p className="text-sm text-slate-500 mb-6">
          {cadastro ? 'Cadastre-se para avaliar produtos.' : 'Entre para avaliar produtos.'}
        </p>

        {erro && <p className="mb-4 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm p-3">{erro}</p>}
        {aviso && (
          <p className="mb-4 rounded-lg bg-green-50 border border-green-100 text-green-700 text-sm p-3">{aviso}</p>
        )}

        <form action={cadastro ? signUp : signIn} className="flex flex-col gap-4">
          {cadastro && (
            <label className="text-sm font-medium text-slate-700">
              Seu nome
              <input name="name" required maxLength={60} className={`${input} mt-1`} />
            </label>
          )}
          <label className="text-sm font-medium text-slate-700">
            E-mail
            <input name="email" type="email" required autoComplete="email" className={`${input} mt-1`} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Senha
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={cadastro ? 'new-password' : 'current-password'}
              className={`${input} mt-1`}
            />
          </label>
          {cadastro && (
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input type="checkbox" name="terms" required className="mt-0.5" />
              <span>
                Li e aceito os{' '}
                <Link href="/termos" target="_blank" className="text-blue-600 underline">Termos de Uso</Link> e a{' '}
                <Link href="/privacidade" target="_blank" className="text-blue-600 underline">Política de Privacidade</Link>.
              </span>
            </label>
          )}
          <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3 rounded-lg">
            {cadastro ? 'Criar conta' : 'Entrar'}
          </button>
        </form>

        <p className="text-sm text-slate-500 mt-6 text-center">
          {cadastro ? (
            <>
              Já tem conta?{' '}
              <Link href="/entrar" className="text-blue-600 font-medium">
                Entrar
              </Link>
            </>
          ) : (
            <>
              Ainda não tem conta?{' '}
              <Link href="/entrar?modo=cadastro" className="text-blue-600 font-medium">
                Cadastre-se
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
