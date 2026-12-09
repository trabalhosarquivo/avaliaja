import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Stars from '@/components/Stars'
import ProductCard from '@/components/ProductCard'
import SetupNotice from '@/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { getProfilePage } from '@/lib/queries'

type Props = { params: Promise<{ id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: 'Perfil' }
}

export default async function PerfilPage({ params }: Props) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const data = await getProfilePage(id)
  if (!data) notFound()
  const { profile, products, reviews } = data
  const name = profile.display_name ?? 'Usuário'

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-4 mb-10">
        <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-2xl font-bold font-display">
          {name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{name}</h1>
          <p className="text-sm text-slate-500">
            Na comunidade desde {new Date(profile.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            {' · '}
            {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
            {' · '}
            {products.length} {products.length === 1 ? 'produto cadastrado' : 'produtos cadastrados'}
          </p>
        </div>
      </div>

      <section className="mb-12">
        <h2 className="text-xl font-bold mb-4">Avaliações</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma avaliação ainda.</p>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 px-6">
            {reviews.map((r) => (
              <div key={r.id} className="py-4 border-b border-slate-100 last:border-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Stars rating={r.rating} />
                  {r.status !== 'approved' && (
                    <span className="text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-full px-2 py-0.5">
                      {r.status === 'pending' ? 'Aguardando aprovação' : 'Não aprovada'}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 ml-auto">
                    {new Date(r.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <p className="text-sm text-slate-800 font-medium">“{r.title}”</p>
                {r.products && (
                  <Link href={`/produto/${r.products.slug}`} className="text-xs text-blue-600 font-medium">
                    {r.products.name}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4">Produtos cadastrados</h2>
        {products.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum produto cadastrado ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
