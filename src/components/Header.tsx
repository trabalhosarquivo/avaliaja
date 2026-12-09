import Link from 'next/link'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAdminCounts, isAdmin } from '@/lib/queries'
import { signOut } from '@/app/auth/actions'

export default async function Header() {
  let userName: string | null = null
  let userId: string | null = null
  let admin = false
  let pending = 0
  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (data.user) {
      userId = data.user.id
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', data.user.id)
        .maybeSingle()
      userName = profile?.display_name ?? data.user.email ?? 'Minha conta'
      admin = await isAdmin()
      if (admin) {
        const c = await getAdminCounts()
        pending = c.products + c.reviews + c.reports
      }
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 h-16">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <svg width="16" height="16" fill="white" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </span>
          <span className="text-lg font-bold text-slate-900 font-display">
            Avalia<span className="text-blue-600">Já</span>
          </span>
        </Link>

        <form action="/busca" className="hidden md:flex flex-1 max-w-xl mx-4">
          <input
            name="q"
            type="search"
            aria-label="Pesquisar produtos"
            placeholder="Pesquise produtos, marcas..."
            className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none"
          />
        </form>

        <nav className="ml-auto flex items-center gap-1 sm:gap-2 text-sm">
          <Link href="/busca" className="md:hidden px-2 sm:px-3 py-2 font-medium text-slate-700">
            Buscar
          </Link>
          <Link href="/produto/novo" className="px-2 sm:px-3 py-2 font-medium text-slate-700 hover:text-blue-700">
            <span className="hidden sm:inline">Cadastrar produto</span>
            <span className="sm:hidden">+ Produto</span>
          </Link>
          {admin && (
            <Link
              href="/admin"
              className="px-2 sm:px-3 py-2 font-semibold text-slate-900 hover:text-blue-700 flex items-center gap-1.5"
            >
              Admin
              {pending > 0 && (
                <span className="bg-red-600 text-white text-xs font-bold rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                  {pending}
                </span>
              )}
            </Link>
          )}
          {userId ? (
            <>
              <Link
                href={`/usuario/${userId}`}
                className="hidden sm:inline font-medium text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-100"
              >
                {userName}
              </Link>
              <form action={signOut}>
                <button className="font-medium text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-100">Sair</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/entrar" className="font-medium text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-100">
                Entrar
              </Link>
              <Link
                href="/entrar?modo=cadastro"
                className="hidden sm:inline font-medium text-white px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700"
              >
                Cadastrar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
