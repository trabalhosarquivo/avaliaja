import type { Metadata } from 'next'
import Link from 'next/link'
import { CONTACT_EMAIL } from '@/lib/site'

export const metadata: Metadata = { title: 'Política de Privacidade' }

// MODELO BASE (LGPD): revise com um profissional jurídico antes de divulgar amplamente.
export default function PrivacidadePage() {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 leading-relaxed text-slate-700 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:mt-8 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Política de Privacidade</h1>
      <p className="text-sm text-slate-500 mb-6">Última atualização: dezembro de 2026</p>

      <p>
        Explicamos aqui quais dados o AvaliaJá coleta, para que usamos e quais são os seus direitos, conforme a
        Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).
      </p>

      <h2>1. Dados que coletamos</h2>
      <ul>
        <li><strong>Conta:</strong> seu nome, e-mail e senha (a senha é guardada de forma criptografada).</li>
        <li><strong>Conteúdo que você publica:</strong> avaliações, produtos cadastrados e fotos enviadas.</li>
        <li><strong>Denúncias</strong> que você enviar.</li>
        <li><strong>Dados técnicos básicos</strong> de acesso (como endereço IP e navegador), gerados pelos serviços de hospedagem.</li>
      </ul>

      <h2>2. Para que usamos</h2>
      <ul>
        <li>criar e manter sua conta e permitir que você publique;</li>
        <li>exibir suas avaliações e seu perfil público (nome e conteúdo publicado);</li>
        <li>moderar o site e prevenir fraudes e abusos;</li>
        <li>enviar e-mails necessários ao funcionamento da conta (como confirmação de cadastro).</li>
      </ul>
      <p>Seu e-mail não é exibido publicamente e não é vendido.</p>

      <h2>3. Com quem compartilhamos</h2>
      <p>
        Usamos prestadores para operar o site: <strong>Supabase</strong> (banco de dados, login e armazenamento
        de fotos) e <strong>Vercel</strong> (hospedagem). Eles tratam os dados apenas para nos prestar o
        serviço. Os links de compra levam a lojas parceiras, que têm políticas próprias.
      </p>

      <h2>4. Cookies</h2>
      <p>
        Usamos apenas cookies essenciais, para manter você conectado. Não usamos cookies de publicidade.
      </p>

      <h2>5. Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção ou exclusão dos seus dados, e apagar suas avaliações pelo próprio
        site. Para exercer qualquer direito previsto na LGPD, escreva para <strong>{CONTACT_EMAIL}</strong>.
      </p>

      <h2>6. Retenção</h2>
      <p>
        Mantemos seus dados enquanto sua conta existir. Ao pedir a exclusão da conta, removemos seus dados
        pessoais, ressalvadas obrigações legais.
      </p>

      <p className="mt-8">
        Veja também os <Link href="/termos" className="text-blue-600 underline">Termos de Uso</Link>.
      </p>
    </article>
  )
}
