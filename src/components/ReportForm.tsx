import Link from 'next/link'
import { reportContent } from '@/app/produto/actions'

type Props = {
  slug: string
  loggedIn: boolean
  reviewId?: string
  productId?: string
}

export default function ReportForm({ slug, loggedIn, reviewId, productId }: Props) {
  if (!loggedIn) {
    return (
      <Link href="/entrar" className="text-xs text-slate-400 hover:text-slate-600">
        Denunciar
      </Link>
    )
  }
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-slate-400 hover:text-slate-600 select-none">Denunciar</summary>
      <form action={reportContent} className="mt-2 flex flex-col gap-2 max-w-sm bg-slate-50 border border-slate-200 rounded-lg p-3">
        <input type="hidden" name="slug" value={slug} />
        {reviewId && <input type="hidden" name="review_id" value={reviewId} />}
        {productId && <input type="hidden" name="product_id" value={productId} />}
        <select name="reason" required defaultValue="" className="border border-slate-200 rounded-md px-2 py-1.5 bg-white">
          <option value="" disabled>Motivo...</option>
          <option value="spam">Spam ou propaganda</option>
          <option value="ofensivo">Ofensivo ou discurso de ódio</option>
          <option value="falso">Falso ou enganoso</option>
          <option value="duplicado">Produto duplicado ou errado</option>
          <option value="outro">Outro</option>
        </select>
        <textarea name="details" rows={2} maxLength={1000} placeholder="Detalhes (opcional)" className="border border-slate-200 rounded-md px-2 py-1.5 bg-white" />
        <button className="self-start bg-slate-800 text-white rounded-md px-3 py-1.5 font-medium">Enviar denúncia</button>
      </form>
    </details>
  )
}
