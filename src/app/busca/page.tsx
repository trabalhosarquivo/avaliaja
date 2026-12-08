import type { Metadata } from 'next'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import SetupNotice from '@/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { searchProducts } from '@/lib/queries'

export const metadata: Metadata = { title: 'Buscar produtos' }

export default async function BuscaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  const { q = '', categoria } = await searchParams
  const products = await searchProducts(q, categoria)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <form action="/busca" className="flex gap-2 max-w-xl mb-8">
        <input
          name="q"
          defaultValue={q}
          aria-label="Pesquisar produtos"
          placeholder="Pesquise produtos, marcas..."
          className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white outline-none focus:border-blue-400"
        />
        {categoria && <input type="hidden" name="categoria" value={categoria} />}
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 rounded-lg">
          Buscar
        </button>
      </form>

      <h1 className="text-2xl font-bold mb-6">
        {q ? `Resultados para “${q}”` : categoria ? 'Produtos da categoria' : 'Todos os produtos'}
      </h1>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center max-w-xl">
          <p className="text-slate-700 font-medium mb-1">Não encontramos nenhum produto.</p>
          <p className="text-sm text-slate-500 mb-5">Que tal cadastrar e ser a primeira pessoa a avaliar?</p>
          <Link
            href={`/produto/novo${q ? `?nome=${encodeURIComponent(q)}` : ''}`}
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-3 rounded-lg"
          >
            Cadastrar este produto
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {products.length > 0 && (
        <p className="mt-10 text-sm text-slate-500">
          Não achou o que procurava?{' '}
          <Link href={`/produto/novo${q ? `?nome=${encodeURIComponent(q)}` : ''}`} className="text-blue-600 font-medium">
            Cadastre o produto
          </Link>
          .
        </p>
      )}
    </div>
  )
}
