import Link from 'next/link'
import Stars from '@/components/Stars'
import type { ProductSummary } from '@/lib/types'

export default function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link
      href={`/produto/${product.slug}`}
      className="block bg-white rounded-xl border border-slate-200 overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative h-44" style={{ backgroundColor: product.image_bg ?? '#ffffff' }}>
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300" aria-hidden="true">
            <svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="12" cy="12" r="3.5" />
            </svg>
          </div>
        )}
        {product.status !== 'approved' && (
          <span
            className={`absolute top-3 right-3 text-xs font-semibold rounded-full px-2.5 py-0.5 border ${
              product.status === 'pending'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {product.status === 'pending' ? 'Aguardando aprovação' : 'Não aprovado'}
          </span>
        )}
        {product.category_name && (
          <span className="absolute top-3 left-3 text-xs font-medium bg-white/90 text-blue-700 border border-blue-100 rounded-full px-2.5 py-0.5">
            {product.category_name}
          </span>
        )}
      </div>
      <div className="p-4">
        {product.brand && (
          <p className="text-xs text-slate-400 mb-0.5 font-medium uppercase tracking-wide">{product.brand}</p>
        )}
        <h3 className="font-semibold text-slate-900 text-[15px] leading-snug mb-2">{product.name}</h3>
        {product.review_count > 0 ? (
          <div className="flex items-center gap-2">
            <Stars rating={product.avg_rating} />
            <span className="text-sm font-semibold text-amber-600">{product.avg_rating}</span>
            <span className="text-xs text-slate-400">
              ({product.review_count.toLocaleString('pt-BR')})
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Ainda sem avaliações</p>
        )}
      </div>
    </Link>
  )
}
