import type { Metadata } from 'next'
import Link from 'next/link'
import SetupNotice from '@/components/SetupNotice'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getCategories } from '@/lib/queries'
import { createProduct } from '@/app/produto/actions'

export const metadata: Metadata = { title: 'Cadastrar produto' }

export default async function NovoProdutoPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; nome?: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />
  const { erro, nome = '' } = await searchParams

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  const categories = await getCategories()
  const field =
    'w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none'

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold mb-2">Cadastrar produto</h1>
      <p className="text-slate-500 mb-6">
        Não achou o produto na busca? Cadastre aqui para que você e outras pessoas possam avaliá-lo.
      </p>

      <div className="rounded-xl bg-blue-50 border border-blue-100 text-blue-900 text-sm p-4 mb-6 leading-relaxed">
        <strong>Antes de cadastrar, procure pelo produto.</strong>{' '}
        <Link href="/busca" className="underline">Ir para a busca</Link>. Cadastre{' '}
        <strong>uma única página por produto</strong>: cores, tamanhos e voltagens diferentes do mesmo
        modelo ficam juntos, e você conta a variação na sua avaliação.
      </div>

      {erro && <p className="mb-4 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm p-3">{erro}</p>}

      {!auth.user ? (
        <p className="text-sm text-slate-600">
          <Link href="/entrar" className="text-blue-600 font-medium">Entre</Link> ou{' '}
          <Link href="/entrar?modo=cadastro" className="text-blue-600 font-medium">crie uma conta</Link> para
          cadastrar um produto.
        </p>
      ) : (
        <form action={createProduct} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-4">
          <label className="text-sm font-medium text-slate-700">
            Nome do produto *
            <input
              name="name"
              required
              minLength={3}
              maxLength={120}
              defaultValue={nome}
              placeholder="Ex: Fritadeira Airfryer RI9217 4,1 L"
              className={`${field} mt-1`}
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Marca
              <input name="brand" maxLength={60} placeholder="Ex: Philips Walita" className={`${field} mt-1`} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Modelo
              <input name="model" maxLength={60} placeholder="Ex: RI9217" className={`${field} mt-1`} />
            </label>
          </div>
          <label className="text-sm font-medium text-slate-700">
            Categoria *
            <select name="category" required defaultValue="" className={`${field} mt-1`}>
              <option value="" disabled>Escolha...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Descrição (opcional)
            <textarea
              name="description"
              rows={4}
              maxLength={1000}
              placeholder="O que é e para que serve. Evite opinião: ela vai na avaliação."
              className={`${field} mt-1`}
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Foto (opcional) — JPG, PNG ou WebP, até 5 MB
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className={`${field} mt-1`} />
          </label>
          <p className="text-xs text-slate-400">
            Envie apenas fotos suas ou que você tenha direito de usar. Ao cadastrar, você concorda com os{' '}
            <Link href="/termos" className="underline">Termos de Uso</Link>.
          </p>
          <button className="self-start bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-3 rounded-lg">
            Cadastrar produto
          </button>
        </form>
      )}
    </div>
  )
}
