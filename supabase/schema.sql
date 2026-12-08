-- =====================================================================
-- AvaliaJá — estrutura do banco de dados (Supabase / PostgreSQL)
-- Como usar: Supabase > SQL Editor > New query > cole TUDO e clique em Run.
-- Pode rodar de novo sem medo: o script não apaga dados existentes.
-- =====================================================================

-- ---------- Tabelas ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id serial primary key,
  slug text not null unique,
  name text not null,
  icon text
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  category_id integer references public.categories (id),
  ean text,
  model text,
  description text,
  image_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Links de "Onde comprar" (afiliados). Só você (admin) cadastra, pelo painel do Supabase.
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  store text not null,
  url text not null,
  price numeric(10, 2),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 3 and 140),
  body text check (char_length(body) <= 5000),
  pros text[] not null default '{}',
  cons text[] not null default '{}',
  recommends boolean not null default true,
  usage_time text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id) -- cada pessoa avalia cada produto uma vez
);

create index if not exists products_category_idx on public.products (category_id);
create index if not exists reviews_product_idx on public.reviews (product_id);
create index if not exists reviews_created_idx on public.reviews (created_at desc);

-- ---------- Visão com nota média e contagem (usada nas listagens) ----------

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
  p.created_by
from public.products p
left join public.categories c on c.id = p.category_id
left join public.reviews r on r.product_id = p.id
group by p.id, c.slug, c.name;

-- ---------- Perfil criado automaticamente quando alguém se cadastra ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'username', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Segurança (Row Level Security) ----------
-- Regra geral: todo mundo LÊ; só quem está logado ESCREVE, e só o que é seu.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.offers enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "perfis visiveis" on public.profiles;
create policy "perfis visiveis" on public.profiles for select using (true);
drop policy if exists "editar proprio perfil" on public.profiles;
create policy "editar proprio perfil" on public.profiles for update using (auth.uid() = id);

drop policy if exists "categorias visiveis" on public.categories;
create policy "categorias visiveis" on public.categories for select using (true);

drop policy if exists "produtos visiveis" on public.products;
create policy "produtos visiveis" on public.products for select using (true);
drop policy if exists "logado cadastra produto" on public.products;
create policy "logado cadastra produto" on public.products
  for insert to authenticated with check (auth.uid() = created_by);

drop policy if exists "ofertas visiveis" on public.offers;
create policy "ofertas visiveis" on public.offers for select using (true);
-- (sem política de escrita: só o administrador altera ofertas, pelo painel do Supabase)

drop policy if exists "avaliacoes visiveis" on public.reviews;
create policy "avaliacoes visiveis" on public.reviews for select using (true);
drop policy if exists "logado avalia" on public.reviews;
create policy "logado avalia" on public.reviews
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "editar propria avaliacao" on public.reviews;
create policy "editar propria avaliacao" on public.reviews
  for update to authenticated using (auth.uid() = user_id);
drop policy if exists "apagar propria avaliacao" on public.reviews;
create policy "apagar propria avaliacao" on public.reviews
  for delete to authenticated using (auth.uid() = user_id);

-- ---------- Categorias iniciais ----------

insert into public.categories (slug, name, icon) values
  ('eletronicos', 'Eletrônicos', '💻'),
  ('cozinha', 'Cozinha', '🍳'),
  ('moda', 'Moda', '👗'),
  ('beleza', 'Beleza', '✨'),
  ('livros', 'Livros', '📚'),
  ('casa', 'Casa', '🏠'),
  ('esportes', 'Esportes', '⚽')
on conflict (slug) do nothing;

-- =====================================================================
-- PARTE 2 — cadastro de produtos pelos usuários, fotos e denúncias
-- =====================================================================

-- Impede o mesmo produto (mesmo nome + marca) duas vezes, mesmo que alguém burle o site.
create unique index if not exists products_name_brand_uniq
  on public.products (lower(name), lower(coalesce(brand, '')));

-- ---------- Denúncias (você lê pelo Table Editor do Supabase) ----------

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  review_id uuid references public.reviews (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  reason text not null,
  details text check (char_length(details) <= 1000),
  status text not null default 'aberta',
  created_at timestamptz not null default now(),
  check (review_id is not null or product_id is not null)
);

alter table public.reports enable row level security;

drop policy if exists "logado denuncia" on public.reports;
create policy "logado denuncia" on public.reports
  for insert to authenticated with check (auth.uid() = reporter_id);
-- (sem política de leitura: só o administrador vê as denúncias, pelo painel)

-- ---------- Fotos de produtos (Storage) ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "fotos publicas" on storage.objects;
create policy "fotos publicas" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "logado envia foto" on storage.objects;
create policy "logado envia foto" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);
