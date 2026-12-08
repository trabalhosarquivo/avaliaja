# AvaliaJá — como colocar no ar (passo a passo, sem experiência)

Esta é a versão **real**, pronta para ser divulgada. Seus amigos entram como usuários comuns, igual a
qualquer outra pessoa: criam conta, cadastram produtos e avaliam.

**O que o site já faz**
- Página inicial, busca (nome/marca/categoria) e página de cada produto (nota média, "% recomendam",
  prós e contras, onde comprar com links de afiliado, avaliações).
- Cadastro e login (e-mail e senha) com aceite dos Termos e da Política de Privacidade.
- **Qualquer usuário cadastra produto** (com foto) e o site avisa se o produto já existe (mesmo nome + marca).
- Avaliar (uma vez por produto), apagar a própria avaliação, perfil público de cada usuário.
- **Denunciar** avaliação ou produto. Termos de Uso, Privacidade (LGPD), sitemap e robots para o Google.

Você usa dois serviços **gratuitos**: **Supabase** (dados, login e fotos) e **Vercel** (publica o site).
Leva uns 40 minutos.

---

## Parte 1 — Banco de dados (Supabase)

1. Crie conta em https://supabase.com → **New project** (nome `avaliaja`, uma senha de banco que você guarda,
   região **South America (São Paulo)**). Espere uns 2 minutos.
2. **SQL Editor → New query**. Abra `supabase/schema.sql`, copie **tudo**, cole e clique em **Run**. Deve dizer "Success".
   (É seguro rodar de novo; não apaga nada.)
3. *(Opcional)* rode também `supabase/seed.sql` para ter 3 produtos de exemplo e ver o site "cheio" nos testes.
   **Apague-os antes de divulgar** (Table Editor → `products` → selecione → delete).
4. **Authentication → Sign In / Providers → Email**:
   - Para amigos entrarem sem fricção, deixe **Confirm email desligado** nos primeiros testes.
   - Para o público em geral, **ligue** (evita contas falsas). O e-mail padrão do Supabase tem limite de envios
     por hora; se crescer, configure um SMTP próprio (Authentication → SMTP Settings).
5. Pegue as chaves: **Project Settings → API** → anote a **Project URL** e a chave **anon/publishable**.
   Nunca use nem divulgue a `service_role`.

## Parte 2 — Testar no seu computador (opcional)

Precisa do Node.js 20+ (https://nodejs.org, versão LTS). Dentro desta pasta:
1. Copie `.env.example` para `.env.local` e preencha.
2. `npm install` e depois `npm run dev`.
3. Abra http://localhost:3000, crie uma conta, cadastre um produto com foto e avalie.

## Parte 3 — Publicar (Vercel)

1. Crie um repositório **privado** no https://github.com e envie esta pasta (**sem** `node_modules` e **sem** `.env.local`).
2. Em https://vercel.com (entre com o GitHub) → **Add New → Project** → escolha o repositório.
3. Em **Environment Variables**, adicione as 4 variáveis do `.env.example`
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_SITE_URL`).
4. **Deploy**. Em ~2 minutos você tem o endereço `https://seu-projeto.vercel.app`.
5. Volte ao Supabase: **Authentication → URL Configuration** → coloque esse endereço em **Site URL**.
6. Se comprar um domínio próprio, adicione-o na Vercel (Settings → Domains) e atualize `NEXT_PUBLIC_SITE_URL`.

---

## Checklist antes de divulgar

- [ ] `NEXT_PUBLIC_CONTACT_EMAIL` preenchido (aparece nos Termos e na Privacidade).
- [ ] Textos de **Termos** e **Privacidade** (`src/app/termos/page.tsx` e `src/app/privacidade/page.tsx`) lidos por você;
      são um modelo-base, e vale uma revisão jurídica antes de crescer.
- [ ] Produtos de exemplo (seed) apagados.
- [ ] Você mesmo cadastrou 1 produto e fez 1 avaliação de ponta a ponta, de um celular.
- [ ] Decidiu sobre "Confirm email" (Parte 1, item 4).

## Como moderar (você é o administrador)

Tudo pelo **Table Editor** do Supabase:
- **reports**: lista de denúncias (coluna `review_id` ou `product_id`, `reason`, `details`). Depois de resolver, mude `status`.
- Para remover uma avaliação ou produto: abra a tabela `reviews` ou `products`, selecione a linha e delete.
- **Links de afiliado**: tabela `offers` (`product_id`, `store`, `url`, `price`). Só você edita; usuários não conseguem.
- Para impedir alguém de usar o site: Authentication → Users → delete/ban.

## Cadastrar link de afiliado em um produto (SQL)

```sql
insert into public.offers (product_id, store, url, price)
values (
  (select id from public.products where slug = 'slug-do-produto'),   -- o slug aparece no endereço da página
  'Amazon', 'https://seu-link-de-afiliado', 199.90
);
```

---

## Limites do plano gratuito (importante saber)

- **Supabase grátis pausa o projeto após ~1 semana sem acesso** (você reativa com um clique). Com uso regular não acontece.
  Para algo público e constante, o plano pago (~US$ 25/mês) evita pausas e dá mais espaço.
- Fotos: 1 GB grátis, no máximo 5 MB cada. Vercel grátis é para uso não comercial; com afiliados você pode precisar do plano Pro.

## O que ainda não existe (próximos passos, quando fizer sentido)

- Editar produto e editar avaliação (hoje dá para apagar a avaliação e escrever de novo).
- Fotos dentro das avaliações, "esta avaliação foi útil?", ordenação/filtros na página do produto.
- Painel de administração próprio (hoje é o Supabase) e limite automático contra spam.
- Recuperação de senha pela tela do site ("esqueci minha senha").
- Programas de afiliados (Amazon, Mercado Livre...) costumam exigir um site já no ar com conteúdo para aprovar.

## Mapa dos arquivos

- `src/app/page.tsx` — início · `src/app/busca` — busca · `src/app/produto/[slug]` — página do produto
- `src/app/produto/novo` — cadastro de produto · `src/app/produto/actions.ts` — avaliar, apagar, cadastrar, denunciar
- `src/app/usuario/[id]` — perfil · `src/app/entrar` e `src/app/auth` — login/cadastro
- `src/app/termos`, `src/app/privacidade` — textos legais · `src/lib/queries.ts` — leituras do banco
- `supabase/schema.sql` — tabelas, regras de segurança, fotos e denúncias
