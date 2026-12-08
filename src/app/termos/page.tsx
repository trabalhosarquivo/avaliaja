import type { Metadata } from 'next'
import Link from 'next/link'
import { CONTACT_EMAIL } from '@/lib/site'

export const metadata: Metadata = { title: 'Termos de Uso' }

// MODELO BASE: revise com um profissional jurídico antes de divulgar amplamente.
export default function TermosPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 leading-relaxed text-slate-700 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:mt-8 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Termos de Uso</h1>
      <p className="text-sm text-slate-500 mb-6">Última atualização: dezembro de 2026</p>

      <p>
        O AvaliaJá é uma plataforma onde pessoas compartilham avaliações de produtos e cadastram produtos para
        que outras pessoas possam avaliá-los. Ao criar uma conta ou usar o site, você concorda com estes termos.
      </p>

      <h2>1. Sua conta</h2>
      <p>
        Você é responsável pelas informações da sua conta e por tudo o que publicar com ela. Use seus dados
        verdadeiros e mantenha sua senha em segurança. Cada pessoa pode manter uma conta.
      </p>

      <h2>2. O que você pode publicar</h2>
      <p>Suas avaliações devem refletir sua experiência real com o produto. Não é permitido:</p>
      <ul>
        <li>avaliações falsas, pagas ou em troca de vantagem sem declarar isso;</li>
        <li>avaliar produtos de empresa própria, de familiares ou de concorrentes de forma a enganar;</li>
        <li>ofensas, discriminação, ameaças, conteúdo ilegal ou que exponha dados pessoais de terceiros;</li>
        <li>spam, propaganda ou links que não tenham relação com o produto;</li>
        <li>fotos de terceiros sem autorização ou que violem direitos autorais.</li>
      </ul>

      <h2>3. Seu conteúdo e nossa licença</h2>
      <p>
        O conteúdo que você publica continua sendo seu. Ao publicá-lo, você nos autoriza, de forma gratuita e
        por prazo indeterminado, a exibi-lo no AvaliaJá e a reproduzi-lo para divulgar o site. Você pode apagar
        suas avaliações a qualquer momento.
      </p>

      <h2>4. Moderação</h2>
      <p>
        Podemos remover conteúdo que viole estes termos e suspender contas, com ou sem aviso prévio. Qualquer
        pessoa pode denunciar conteúdo pelo botão “Denunciar”.
      </p>

      <h2>5. Links de compra e comissões</h2>
      <p>
        Alguns links de “Onde comprar” são links de afiliado: se você comprar por eles, o AvaliaJá pode receber
        uma comissão, sem custo adicional para você. Isso não altera as avaliações publicadas. Preços e
        disponibilidade são das lojas e podem mudar sem aviso.
      </p>

      <h2>6. Limitação de responsabilidade</h2>
      <p>
        As avaliações são opiniões pessoais dos usuários. O AvaliaJá não garante a exatidão delas nem se
        responsabiliza por decisões de compra tomadas com base no site, nem por problemas com as lojas.
      </p>

      <h2>7. Alterações e contato</h2>
      <p>
        Podemos atualizar estes termos; a data acima indica a versão atual. Dúvidas ou pedidos de remoção:{' '}
        <strong>{CONTACT_EMAIL}</strong>. Veja também a{' '}
        <Link href="/privacidade" className="text-blue-600 underline">Política de Privacidade</Link>.
      </p>
    </article>
  )
}
