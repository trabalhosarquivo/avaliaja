-- =====================================================================
-- AvaliaJá — ATUALIZAÇÃO 2: moderação (aprovação) e administrador
-- Como usar: Supabase > SQL Editor > New query > cole TUDO > Run.
-- Pode rodar de novo sem medo. Rode ANTES de enviar o código novo ao GitHub.
-- Instalação nova: rode nesta ordem  schema.sql  ->  este arquivo  ->  seed.sql
--
-- Regras que este arquivo cria:
--  * Produto novo: fica "pendente" (só o autor e o administrador veem) até ser aprovado.
--  * Avaliação: a PRIMEIRA de cada pessoa fica pendente. Depois que o administrador
--    aprova uma, a pessoa vira "de confiança" e as próximas já saem publicadas.
--  * Avaliações pendentes não entram na nota média.
--  * Só o administrador aprova, rejeita, remove e cadastra links de compra.
--  * Ninguém consegue se promover a administrador pelo site.
-- =====================================================================

-- ---------- Perfil: administrador e pessoa de confiança ----------

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists trusted boolean not null default false;

-- A pessoa só pode editar campos "comuns" do próprio perfil (nunca is_admin/trusted).
revoke update on public.profiles from authenticated;
grant update (username, display_name, avatar_url, bio) on public.profiles to authenticated;

-- ---------- Status dos produtos e das avaliações ----------
-- O que já existe hoje vira "aprovado"; o que for criado daqui para frente nasce "pendente".

alter table public.products add column if not exists status text not null default 'approved'
  check (status in ('pending', 'approved', 'rejected'));
alter table public.products alter column status set default 'pending';

alter table public.reviews add column if not exists status text not null default 'approved'
  check (status in ('pending', 'approved', 'rejected'));
alter table public.reviews alter column status set default 'pending';

alter table public.reports alter column status set default 'aberta';

create index if not exists products_status_idx on public.products (status);
create index if not exists reviews_status_idx on public.reviews (status);

-- ---------- Função: "quem está logado é administrador?" ----------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Gatilhos: o status inicial é decidido pelo banco, não pelo site ----------

create or replace function public.force_pending_product()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- pelo site (usuário logado comum) o produto sempre nasce pendente
  if auth.uid() is not null and not public.is_admin() then
    new.status := 'pending';
  end if;
  return new;
end;
$$;

drop trigger if exists products_force_pending on public.products;
create trigger products_force_pending
  before insert on public.products
  for each row execute function public.force_pending_product();

create or replace function public.set_review_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if public.is_admin()
       or exists (select 1 from public.profiles p where p.id = auth.uid() and p.trusted) then
      new.status := 'approved';
    else
      new.status := 'pending';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_set_status on public.reviews;
create trigger reviews_set_status
  before insert on public.reviews
  for each row execute function public.set_review_status();

-- Ao aprovar uma avaliação, o autor passa a ser "de confiança".
create or replace function public.promote_trusted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    update public.profiles set trusted = true where id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_promote_trusted on public.reviews;
create trigger reviews_promote_trusted
  after update of status on public.reviews
  for each row execute function public.promote_trusted();

-- ---------- Quem vê o quê ----------

drop policy if exists "produtos visiveis" on public.products;
create policy "produtos visiveis" on public.products
  for select using (status = 'approved' or created_by = auth.uid() or public.is_admin());

drop policy if exists "avaliacoes visiveis" on public.reviews;
create policy "avaliacoes visiveis" on public.reviews
  for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());

-- (a edição da própria avaliação sai: ela permitiria a pessoa se auto-aprovar)
drop policy if exists "editar propria avaliacao" on public.reviews;

-- ---------- O que só o administrador faz ----------

drop policy if exists "admin altera produtos" on public.products;
create policy "admin altera produtos" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin apaga produtos" on public.products;
create policy "admin apaga produtos" on public.products
  for delete to authenticated using (public.is_admin());

drop policy if exists "admin altera avaliacoes" on public.reviews;
create policy "admin altera avaliacoes" on public.reviews
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin gerencia ofertas" on public.offers;
create policy "admin gerencia ofertas" on public.offers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin le denuncias" on public.reports;
create policy "admin le denuncias" on public.reports
  for select to authenticated using (public.is_admin());

drop policy if exists "admin atualiza denuncias" on public.reports;
create policy "admin atualiza denuncias" on public.reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Permissões de tabela (as regras acima decidem QUEM pode de fato).
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.offers to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select on public.profiles to anon, authenticated;

-- ---------- Cor de fundo da foto (preenche o espaço ao redor da foto) ----------

alter table public.products add column if not exists image_bg text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_image_bg_check') then
    alter table public.products
      add constraint products_image_bg_check check (image_bg is null or image_bg ~ '^#[0-9a-fA-F]{6}$');
  end if;
end $$;

-- ---------- Nota média: só avaliações aprovadas entram na conta ----------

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

-- =====================================================================
-- DEPOIS de rodar este arquivo, torne a SUA conta administradora
-- (troque pelo e-mail com que você se cadastrou NO SITE) e rode:
--
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'SEU-EMAIL-AQUI');
-- =====================================================================
