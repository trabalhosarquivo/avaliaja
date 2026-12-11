import Link from 'next/link'
import Stars from '@/components/Stars'
import ProductCard from '@/components/ProductCard'
import SetupNotice from '@/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { getCategories, getRecentReviews, getTopProducts } from '@/lib/queries'

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const h = Math.floor(diff / 3_600_000)
  if (h < 1) return 'agora há pouco'
  if (h < 24) return `${h}h atrás`
  return `${Math.floor(h / 24)}d atrás`
}

export default async function Home() {
  if (!isSupabaseConfigured()) return <SetupNotice />

  const [products, categories, reviews] = await Promise.all([
    getTopProducts(6),
    getCategories(),
    getRecentReviews(4),
  ])

  return (
    <>
      <section
        className="relative py-20 sm:py-24 px-4 border-b border-slate-200"
        style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #f0f9ff 50%, #f8fafc 100%)' }}
      >
        <div className="relative max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-4 tracking-tight">
            Saiba o que as pessoas estão falando sobre <span className="text-blue-600">qualquer produto</span>
          </h1>
          <p className="text-lg text-slate-500 mb-10 max-w-xl mx-auto leading-relaxed">
            Reviews reais da comunidade antes de você comprar.
          </p>
          <form
            action="/busca"
            className="flex flex-col sm:flex-row gap-3 bg-white border border-slate-200 rounded-2xl p-2 shadow-lg max-w-2xl mx-auto"
          >
            <input
              name="q"
              aria-label="Pesquisar produtos"
              placeholder="Ex: airfryer, fone de ouvido, tênis de corrida..."
              className="flex-1 text-[15px] text-slate-800 placeholder-slate-400 bg-transparent outline-none px-3 py-2"
            />
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-3 rounded-xl">
              Buscar
            </button>
          </form>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Produtos mais avaliados</h2>
          <Link href="/busca" className="text-sm text-blue-600 font-medium">
            Ver todos →
          </Link>
        </div>
        {products.length === 0 ? (
          <p className="text-slate-500">Nenhum produto cadastrado ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">Categorias</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/busca?categoria=${c.slug}`}
              className="flex flex-col items-center gap-2 p-5 rounded-xl border border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50 text-center"
            >
              <span className="text-3xl leading-none">{c.icon}</span>
              <span className="text-sm font-semibold text-slate-800">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div
          className="rounded-2xl p-8 sm:p-10 text-center text-white"
          style={{ background: 'linear-gradient(145deg, #1d4ed8 0%, #2563eb 60%, #3b82f6 100%)' }}
        >
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">Comprou algo recentemente?</h2>
          <p className="text-blue-100 text-sm sm:text-base mb-6 max-w-xl mx-auto">
            Ajude outras pessoas a decidir melhor com a sua experiência real. Procure o produto ou cadastre um novo.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/busca" className="bg-white text-blue-700 font-bold text-sm px-6 py-3 rounded-xl hover:bg-blue-50">
              Avaliar um produto
            </Link>
            <Link href="/produto/novo" className="bg-white/10 border border-white/30 text-white font-semibold text-sm px-6 py-3 rounded-xl hover:bg-white/20">
              Cadastrar produto
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Avaliações recentes</h2>
        <div className="bg-white rounded-2xl border border-slate-200 px-6 py-2">
          {reviews.length === 0 && <p className="py-6 text-slate-500 text-sm">Seja o primeiro a avaliar um produto.</p>}
          {reviews.map((r) => (
            <div key={r.id} className="py-4 border-b border-slate-100 last:border-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-sm font-semibold text-slate-800">
                  {r.profiles?.display_name ?? 'Usuário'}
                </span>
                <Stars rating={r.rating} />
                <span className="text-xs text-slate-400 ml-auto">{timeAgo(r.created_at)}</span>
              </div>
              <p className="text-sm text-slate-700 mb-1">“{r.title}”</p>
              {r.products && (
                <Link href={`/produto/${r.products.slug}`} className="text-xs text-blue-600 font-medium">
                  {r.products.name}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
