-- =====================================================================
-- AvaliaJá — ATUALIZAÇÃO 3: fotos sem atrito (cor de fundo ao redor da foto)
-- Como usar: Supabase > SQL Editor > New query > cole TUDO > Run.
-- Pode rodar de novo sem medo. Rode ANTES de enviar o código novo ao GitHub.
-- Instalação nova: schema.sql -> atualizacao-2-moderacao.sql -> este arquivo -> seed.sql
-- =====================================================================

-- Guarda a cor da borda da foto (ex.: #f4f4f4), usada para preencher o espaço
-- quando a foto não tem a mesma proporção do quadro. Vazio = branco.
alter table public.products add column if not exists image_bg text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_image_bg_check') then
    alter table public.products
      add constraint products_image_bg_check check (image_bg is null or image_bg ~ '^#[0-9a-fA-F]{6}$');
  end if;
end $$;

-- A lista de produtos passa a trazer essa cor.
create or replace view public.products_with_stats
with (security_invoker = true) as
select
  p.id,
  p.slug,
  p.name,
  p.brand,
  p.description,
  p.image_url,
  p.created_at,
  c.slug as category_slug,
  c.name as category_name,
  coalesce(round(avg(r.rating)::numeric, 1), 0) as avg_rating,
  count(r.id) as review_count,
  case
    when count(r.id) = 0 then null
    else round(100.0 * count(*) filter (where r.recommends) / count(r.id))
  end as recommend_pct,
  p.created_by,
  p.status,
  p.image_bg
from public.products p
left join public.categories c on c.id = p.category_id
left join public.reviews r on r.product_id = p.id and r.status = 'approved'
group by p.id, c.slug, c.name;
