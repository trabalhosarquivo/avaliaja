import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Stars from '@/components/Stars'
import SetupNotice from '@/components/SetupNotice'
import PhotoInput from '@/components/PhotoInput'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import { getAdminData, isAdmin } from '@/lib/queries'
import {
  addOffer,
  deleteOffer,
  removeProductPhoto,
  removeReportedContent,
  replaceProductPhoto,
  resolveReport,
  setProductStatus,
  setReviewStatus,
} from '@/app/admin/actions'

export const metadata: Metadata = { title: 'Administração', robots: { index: false, follow: false } }

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const REASONS: Record<string, string> = {
  spam: 'Spam ou propaganda',
  ofensivo: 'Ofensivo ou discurso de ódio',
  falso: 'Falso ou enganoso',
  duplicado: 'Produto duplicado ou errado',
  outro: 'Outro',
}

function Buttons({
  action,
  id,
  approveLabel = 'Aprovar',
}: {
  action: (formData: FormData) => Promise<void>
  id: string
  approveLabel?: string
}) {
  return (
    <div className="flex gap-2 shrink-0">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="status" value="approved" />
        <button className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
          {approveLabel}
        </button>
      </form>
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="status" value="rejected" />
        <button className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2 rounded-lg">
          Rejeitar
        </button>
      </form>
    </div>
  )
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; erro?: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  if (!(await isAdmin())) notFound()

  const { aviso, erro } = await searchParams
  const { products, reviews, reports, offers, approvedProducts, photoProducts } = await getAdminData()
  const field = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:border-blue-400 outline-none'
  const card = 'bg-white rounded-2xl border border-slate-200'

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold mb-1">Administração</h1>
      <p className="text-slate-500 mb-6">Fila de aprovação, denúncias e links de compra.</p>

      <nav className="flex flex-wrap gap-2 mb-8 text-sm">
        <a href="#produtos" className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-medium">
          Produtos pendentes ({products.length})
        </a>
        <a href="#avaliacoes" className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-medium">
          Avaliações pendentes ({reviews.length})
        </a>
        <a href="#denuncias" className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-medium">
          Denúncias ({reports.length})
        </a>
        <a href="#fotos" className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-medium">
          Fotos dos produtos
        </a>
        <a href="#links" className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-medium">
          Links de compra
        </a>
      </nav>

      {aviso && <p className="mb-6 rounded-lg bg-green-50 border border-green-100 text-green-700 text-sm p-3">{aviso}</p>}
      {erro && <p className="mb-6 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm p-3">{erro}</p>}

      {/* ------------------------------------------------ produtos */}
      <section id="produtos" className="mb-12 scroll-mt-24">
        <h2 className="text-xl font-bold mb-3">Produtos aguardando aprovação</h2>
        {products.length === 0 ? (
          <p className="text-sm text-slate-500">Nada pendente. 🎉</p>
        ) : (
          <div className="flex flex-col gap-3">
            {products.map((p) => (
              <div key={p.id} className={`${card} p-4 flex flex-col sm:flex-row gap-4 sm:items-center`}>
                <div
                  className="w-full sm:w-24 h-24 rounded-lg border border-slate-200 overflow-hidden shrink-0"
                  style={{ backgroundColor: p.image_bg ?? '#ffffff' }}
                >
                  {p.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="w-full h-full object-contain" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">
                    {[p.brand, p.categories?.name].filter(Boolean).join(' · ')} · enviado por{' '}
                    {p.profiles?.display_name ?? 'usuário'}
                  </p>
                  {p.description && <p className="text-sm text-slate-600 mt-1 line-clamp-2">{p.description}</p>}
                  <Link href={`/produto/${p.slug}`} className="text-xs text-blue-600 font-medium">
                    Ver página
                  </Link>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-600 select-none">
                      Trocar ou remover a foto
                    </summary>
                    <form action={replaceProductPhoto} className="mt-2 flex flex-col gap-2 max-w-sm">
                      <input type="hidden" name="product_id" value={p.id} />
                      <input type="hidden" name="from" value="produtos" />
                      <PhotoInput label="Nova foto" />
                      <button className="self-start bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-md">
                        Salvar nova foto
                      </button>
                    </form>
                    {p.image_url && (
                      <form action={removeProductPhoto} className="mt-2">
                        <input type="hidden" name="product_id" value={p.id} />
                        <input type="hidden" name="from" value="produtos" />
                        <button className="text-xs text-red-600 hover:underline">Remover a foto atual</button>
                      </form>
                    )}
                  </details>
                </div>
                <Buttons action={setProductStatus} id={p.id} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------ avaliações */}
      <section id="avaliacoes" className="mb-12 scroll-mt-24">
        <h2 className="text-xl font-bold mb-1">Avaliações aguardando aprovação</h2>
        <p className="text-xs text-slate-500 mb-3">
          Ao aprovar, a pessoa passa a ser “de confiança” e as próximas avaliações dela saem publicadas direto.
        </p>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">Nada pendente. 🎉</p>
        ) : (
          <div className="flex flex-col gap-3">
            {reviews.map((r) => (
              <div key={r.id} className={`${card} p-4 flex flex-col sm:flex-row gap-4 sm:items-start`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-sm font-semibold">{r.profiles?.display_name ?? 'Usuário'}</span>
                    <Stars rating={r.rating} />
                    <span className="text-xs text-slate-400">{r.recommends ? '👍 recomenda' : '👎 não recomenda'}</span>
                  </div>
                  {r.products && (
                    <Link href={`/produto/${r.products.slug}`} className="text-xs text-blue-600 font-medium">
                      {r.products.name}
                    </Link>
                  )}
                  <p className="font-medium text-slate-900 mt-1">{r.title}</p>
                  {r.body && <p className="text-sm text-slate-700 whitespace-pre-line mt-1">{r.body}</p>}
                  {r.pros.length > 0 && <p className="text-xs text-green-700 mt-2">＋ {r.pros.join(' · ')}</p>}
                  {r.cons.length > 0 && <p className="text-xs text-red-700 mt-1">－ {r.cons.join(' · ')}</p>}
                </div>
                <Buttons action={setReviewStatus} id={r.id} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------ denúncias */}
      <section id="denuncias" className="mb-12 scroll-mt-24">
        <h2 className="text-xl font-bold mb-3">Denúncias abertas</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma denúncia. 🎉</p>
        ) : (
          <div className="flex flex-col gap-3">
            {reports.map((d) => {
              const isReview = Boolean(d.review_id)
              const slug = isReview ? d.reviews?.products?.slug : d.products?.slug
              return (
                <div key={d.id} className={`${card} p-4`}>
                  <p className="text-sm">
                    <span className="font-semibold">{REASONS[d.reason] ?? d.reason}</span>
                    <span className="text-slate-500"> · por {d.profiles?.display_name ?? 'usuário'}</span>
                  </p>
                  {d.details && <p className="text-sm text-slate-600 mt-1">“{d.details}”</p>}
                  <div className="mt-2 rounded-lg bg-slate-50 border border-slate-100 p-3 text-sm">
                    {isReview ? (
                      <>
                        <p className="text-xs text-slate-500 mb-1">Avaliação denunciada:</p>
                        <p className="font-medium">{d.reviews?.title}</p>
                        {d.reviews?.body && <p className="text-slate-700 whitespace-pre-line">{d.reviews.body}</p>}
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-slate-500 mb-1">Produto denunciado:</p>
                        <p className="font-medium">{d.products?.name}</p>
                      </>
                    )}
                    {slug && (
                      <Link href={`/produto/${slug}`} className="text-xs text-blue-600 font-medium">
                        Ver página do produto
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 items-start">
                    <form action={resolveReport}>
                      <input type="hidden" name="id" value={d.id} />
                      <button className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2 rounded-lg">
                        Ignorar (marcar como resolvida)
                      </button>
                    </form>
                    <details>
                      <summary className="cursor-pointer text-sm font-semibold text-red-700 px-4 py-2 rounded-lg border border-red-200 select-none">
                        Remover {isReview ? 'avaliação' : 'produto'}…
                      </summary>
                      <form action={removeReportedContent} className="mt-2">
                        <input type="hidden" name="kind" value={isReview ? 'review' : 'product'} />
                        <input type="hidden" name="target_id" value={(isReview ? d.review_id : d.product_id) ?? ''} />
                        <button className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
                          Confirmar remoção (não dá para desfazer)
                        </button>
                      </form>
                    </details>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* ------------------------------------------------ fotos */}
      <section id="fotos" className="mb-12 scroll-mt-24">
        <h2 className="text-xl font-bold mb-1">Fotos dos produtos</h2>
        <p className="text-xs text-slate-500 mb-3">
          Os 60 produtos aprovados mais recentes. Troque por uma foto melhor quando quiser; a foto antiga some do site.
        </p>
        {photoProducts.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum produto aprovado ainda.</p>
        ) : (
          <div className={`${card} divide-y divide-slate-100`}>
            {photoProducts.map((p) => (
              <div key={p.id} className="p-3 flex gap-3 items-start">
                <div
                  className="w-20 h-16 rounded-lg border border-slate-200 overflow-hidden shrink-0"
                  style={{ backgroundColor: p.image_bg ?? '#ffffff' }}
                >
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 bg-slate-50">
                      sem foto
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {p.name}
                    {p.brand && <span className="text-slate-400"> · {p.brand}</span>}
                  </p>
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs font-semibold text-blue-600 select-none">
                      Trocar foto
                    </summary>
                    <form action={replaceProductPhoto} className="mt-2 flex flex-col gap-2 max-w-sm">
                      <input type="hidden" name="product_id" value={p.id} />
                      <input type="hidden" name="from" value="fotos" />
                      <PhotoInput label="Nova foto" />
                      <button className="self-start bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-md">
                        Salvar nova foto
                      </button>
                    </form>
                    {p.image_url && (
                      <form action={removeProductPhoto} className="mt-2">
                        <input type="hidden" name="product_id" value={p.id} />
                        <input type="hidden" name="from" value="fotos" />
                        <button className="text-xs text-red-600 hover:underline">Remover a foto atual</button>
                      </form>
                    )}
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------ links de compra */}
      <section id="links" className="mb-12 scroll-mt-24">
        <h2 className="text-xl font-bold mb-3">Links de compra (afiliados)</h2>
        <form action={addOffer} className={`${card} p-4 grid sm:grid-cols-2 gap-3 mb-4`}>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Produto
            <select name="product_id" required defaultValue="" className={`${field} mt-1`}>
              <option value="" disabled>Escolha...</option>
              {approvedProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.brand ? ` (${p.brand})` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Loja
            <input name="store" required maxLength={40} placeholder="Ex: Amazon" className={`${field} mt-1`} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Preço (opcional)
            <input name="price" inputMode="decimal" placeholder="Ex: 199,90" className={`${field} mt-1`} />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Link (de afiliado)
            <input name="url" type="url" required placeholder="https://..." className={`${field} mt-1`} />
          </label>
          <button className="sm:col-span-2 self-start bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-2.5 rounded-lg">
            Adicionar link
          </button>
        </form>

        {offers.length > 0 && (
          <div className={`${card} divide-y divide-slate-100`}>
            {offers.map((o) => (
              <div key={o.id} className="p-3 flex items-center gap-3 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {o.products?.name} <span className="text-slate-400">· {o.store}</span>
                    {o.price !== null && <span className="text-blue-700"> · {brl.format(Number(o.price))}</span>}
                  </p>
                  <a href={o.url} target="_blank" rel="noopener noreferrer nofollow" className="text-xs text-slate-400 truncate block">
                    {o.url}
                  </a>
                </div>
                <form action={deleteOffer}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="text-xs text-red-600 hover:underline">Apagar</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
