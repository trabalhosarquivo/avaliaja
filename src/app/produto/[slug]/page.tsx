import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Stars from '@/components/Stars'
import SetupNotice from '@/components/SetupNotice'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getProductBySlug } from '@/lib/queries'
import { deleteReview, submitReview } from '@/app/produto/actions'
import ReportForm from '@/components/ReportForm'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ erro?: string; ok?: string; novo?: string; existe?: string; apagada?: string; denunciado?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isSupabaseConfigured()) return { title: 'Produto' }
  const { slug } = await params
  const data = await getProductBySlug(slug)
  if (!data) return { title: 'Produto não encontrado' }
  return {
    title: `${data.product.name} — avaliações`,
    description: `Veja o que a comunidade acha de ${data.product.name}. Nota média ${data.product.avg_rating}/5.`,
  }
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default async function ProdutoPage({ params, searchParams }: Props) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  const { slug } = await params
  const { erro, ok, novo, existe, apagada, denunciado } = await searchParams
  const data = await getProductBySlug(slug)
  if (!data) notFound()
  const { product, offers, reviews } = data

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  const myReview = auth.user ? reviews.find((r) => r.user_id === auth.user!.id) : undefined
  const field =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:border-blue-400 outline-none'

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <nav className="text-sm text-slate-500 mb-6">
        <Link href="/" className="hover:text-blue-600">Início</Link>
        {product.category_name && (
          <>
            {' / '}
            <Link href={`/busca?categoria=${product.category_slug}`} className="hover:text-blue-600">
              {product.category_name}
            </Link>
          </>
        )}
      </nav>

      {novo && (
        <p className="mb-6 rounded-lg bg-green-50 border border-green-100 text-green-700 text-sm p-3">
          Produto enviado para aprovação! Por enquanto só você enxerga esta página. Assim que for aprovado, ele
          aparece para todo mundo. Enquanto isso, já pode deixar a sua avaliação.
        </p>
      )}
      {existe && (
        <p className="mb-6 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-sm p-3">
          Este produto já estava cadastrado, então levamos você até ele. Deixe sua avaliação abaixo.
        </p>
      )}
      {apagada && (
        <p className="mb-6 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-sm p-3">
          Sua avaliação foi apagada.
        </p>
      )}
      {denunciado && (
        <p className="mb-6 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-sm p-3">
          Denúncia enviada. Obrigado por ajudar a manter o site confiável.
        </p>
      )}

      {product.status === 'pending' && (
        <p className="mb-6 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm p-3">
          <strong>Aguardando aprovação.</strong> Este produto só aparece para quem o cadastrou e para o administrador.
        </p>
      )}
      {product.status === 'rejected' && (
        <p className="mb-6 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm p-3">
          <strong>Produto não aprovado.</strong> Ele não aparece para o público.
        </p>
      )}

      <div className="grid md:grid-cols-2 gap-8 mb-12">
        <div
          className="rounded-2xl overflow-hidden aspect-[4/3] border border-slate-200"
          style={{ backgroundColor: product.image_bg ?? '#ffffff' }}
        >
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300 text-sm">
              Sem foto
            </div>
          )}
        </div>
        <div>
          {product.brand && (
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-1">{product.brand}</p>
          )}
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{product.name}</h1>
          {product.review_count > 0 ? (
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <Stars rating={product.avg_rating} />
              <span className="font-semibold text-amber-600">{product.avg_rating}</span>
              <span className="text-sm text-slate-500">
                {product.review_count} {product.review_count === 1 ? 'avaliação' : 'avaliações'}
              </span>
              {product.recommend_pct !== null && (
                <span className="text-sm font-medium text-green-700 bg-green-50 border border-green-100 rounded-full px-3 py-0.5">
                  {product.recommend_pct}% recomendam
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 mb-4">Ainda sem avaliações. Seja o primeiro!</p>
          )}
          {product.description && <p className="text-slate-600 leading-relaxed mb-6">{product.description}</p>}

          {offers.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Onde comprar</h2>
              <ul className="flex flex-col gap-2">
                {offers.map((o) => (
                  <li key={o.id}>
                    <a
                      href={o.url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 hover:border-blue-300"
                    >
                      <span className="text-sm font-medium text-slate-800">{o.store}</span>
                      <span className="text-sm font-semibold text-blue-700">
                        {o.price !== null ? brl.format(Number(o.price)) : 'Ver oferta'} →
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-400 mt-2">
                Preços podem mudar. Podemos receber comissão pelas compras, sem custo extra para você.
              </p>
            </div>
          )}
          <div className="mt-4">
            <ReportForm slug={product.slug} productId={product.id} loggedIn={Boolean(auth.user)} />
          </div>
        </div>
      </div>

      <section id="avaliacoes" className="mb-12">
        <h2 className="text-2xl font-bold mb-4">Avaliações</h2>
        {ok && (
          <p className="mb-4 rounded-lg bg-green-50 border border-green-100 text-green-700 text-sm p-3">
            {ok === 'pendente'
              ? 'Avaliação enviada! Como é a sua primeira, ela passa por uma aprovação e por enquanto só você a vê. As próximas já saem publicadas.'
              : 'Avaliação publicada. Obrigado!'}
          </p>
        )}
        {reviews.length === 0 ? (
          <p className="text-slate-500 text-sm">Nenhuma avaliação ainda.</p>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 px-6">
            {reviews.map((r) => (
              <article key={r.id} className="py-5 border-b border-slate-100 last:border-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Link href={`/usuario/${r.user_id}`} className="text-sm font-semibold text-slate-800 hover:text-blue-600">
                    {r.profiles?.display_name ?? 'Usuário'}
                  </Link>
                  <Stars rating={r.rating} />
                  {r.status !== 'approved' && (
                    <span className="text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-full px-2 py-0.5">
                      {r.status === 'pending' ? 'Aguardando aprovação (só você vê)' : 'Não aprovada'}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 ml-auto">
                    {new Date(r.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">{r.title}</h3>
                {r.body && <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{r.body}</p>}
                {(r.pros.length > 0 || r.cons.length > 0) && (
                  <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
                    {r.pros.length > 0 && (
                      <ul className="text-green-800 bg-green-50 rounded-lg p-3 space-y-1">
                        {r.pros.map((p, i) => <li key={i}>＋ {p}</li>)}
                      </ul>
                    )}
                    {r.cons.length > 0 && (
                      <ul className="text-red-800 bg-red-50 rounded-lg p-3 space-y-1">
                        {r.cons.map((c, i) => <li key={i}>－ {c}</li>)}
                      </ul>
                    )}
                  </div>
                )}
                <p className="text-xs text-slate-400 mt-3">
                  {r.recommends ? '👍 Recomenda' : '👎 Não recomenda'}
                  {r.usage_time ? ` · Usa há ${r.usage_time}` : ''}
                </p>
                <div className="mt-2">
                  {auth.user?.id === r.user_id ? (
                    <form action={deleteReview}>
                      <input type="hidden" name="slug" value={product.slug} />
                      <input type="hidden" name="review_id" value={r.id} />
                      <button className="text-xs text-red-600 hover:underline">Apagar minha avaliação</button>
                    </form>
                  ) : (
                    <ReportForm slug={product.slug} reviewId={r.id} loggedIn={Boolean(auth.user)} />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="avaliar" className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-xl font-bold mb-4">Deixe sua avaliação</h2>
        {erro && <p className="mb-4 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm p-3">{erro}</p>}
        {!auth.user ? (
          <p className="text-sm text-slate-600">
            <Link href="/entrar" className="text-blue-600 font-medium">Entre</Link> ou{' '}
            <Link href="/entrar?modo=cadastro" className="text-blue-600 font-medium">crie uma conta</Link> para avaliar.
          </p>
        ) : myReview ? (
          <p className="text-sm text-slate-600">Você já avaliou este produto. Obrigado!</p>
        ) : (
          <form action={submitReview} className="flex flex-col gap-4">
            <input type="hidden" name="slug" value={product.slug} />
            <input type="hidden" name="product_id" value={product.id} />
            <fieldset>
              <legend className="text-sm font-medium text-slate-700 mb-1">Nota</legend>
              <div className="flex gap-4 text-sm">
                {[5, 4, 3, 2, 1].map((n) => (
                  <label key={n} className="flex items-center gap-1">
                    <input type="radio" name="rating" value={n} required /> {n}★
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="text-sm font-medium text-slate-700">
              Título
              <input name="title" required minLength={3} maxLength={140} className={`${field} mt-1`} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Sua experiência
              <textarea name="body" rows={4} maxLength={5000} className={`${field} mt-1`} />
            </label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700">
                Pontos positivos (um por linha)
                <textarea name="pros" rows={3} className={`${field} mt-1`} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Pontos negativos (um por linha)
                <textarea name="cons" rows={3} className={`${field} mt-1`} />
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700">
                Recomendaria?
                <select name="recommends" className={`${field} mt-1`} defaultValue="sim">
                  <option value="sim">Sim</option>
                  <option value="nao">Não</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Tempo de uso (opcional)
                <input name="usage_time" placeholder="Ex: 6 meses" maxLength={40} className={`${field} mt-1`} />
              </label>
            </div>
            <button className="self-start bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-3 rounded-lg">
              Publicar avaliação
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
