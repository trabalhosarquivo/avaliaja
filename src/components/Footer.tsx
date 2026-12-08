import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-10 px-4 mt-16">
      <div className="max-w-7xl mx-auto flex flex-col gap-4 text-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            <span className="font-display font-bold text-white">
              Avalia<span className="text-blue-400">Já</span>
            </span>{' '}
            — avaliações reais feitas pela comunidade.
          </p>
          <nav className="flex gap-5">
            <Link href="/busca" className="hover:text-white">Buscar</Link>
            <Link href="/produto/novo" className="hover:text-white">Cadastrar produto</Link>
            <Link href="/termos" className="hover:text-white">Termos de Uso</Link>
            <Link href="/privacidade" className="hover:text-white">Privacidade</Link>
          </nav>
        </div>
        <p className="text-xs text-slate-500 text-center sm:text-left">
          Alguns links de compra podem gerar comissão para o site, sem custo extra para você.
        </p>
      </div>
    </footer>
  )
}
