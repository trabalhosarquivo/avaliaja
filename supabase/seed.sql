-- =====================================================================
-- Produtos e ofertas de EXEMPLO, só para você ver o site funcionando.
-- Rode DEPOIS do schema.sql e do atualizacao-2-moderacao.sql (SQL Editor > New query > cole > Run).
-- Depois você apaga estes exemplos e cadastra os produtos reais.
-- Os links de compra abaixo são fictícios (#): troque pelos seus links de afiliado.
-- =====================================================================

insert into public.products (slug, name, brand, category_id, description, image_url, status)
select 'fritadeira-airfryer-philips-walita-ri9217', 'Fritadeira Airfryer Philips Walita RI9217', 'Philips Walita',
  (select id from public.categories where slug = 'cozinha'),
  'Fritadeira elétrica sem óleo com tecnologia de ar quente, ideal para o dia a dia.',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=600&fit=crop&auto=format', 'approved'
where not exists (select 1 from public.products where slug = 'fritadeira-airfryer-philips-walita-ri9217');

insert into public.products (slug, name, brand, category_id, description, image_url, status)
select 'airpods-pro-2-geracao', 'AirPods Pro 2ª Geração', 'Apple',
  (select id from public.categories where slug = 'eletronicos'),
  'Fones sem fio com cancelamento ativo de ruído e estojo de carregamento.',
  'https://images.unsplash.com/photo-1588423771073-b8903fead7b1?w=800&h=600&fit=crop&auto=format', 'approved'
where not exists (select 1 from public.products where slug = 'airpods-pro-2-geracao');

insert into public.products (slug, name, brand, category_id, description, image_url, status)
select 'tenis-nike-revolution-6', 'Tênis Nike Revolution 6', 'Nike',
  (select id from public.categories where slug = 'esportes'),
  'Tênis de corrida leve, com amortecimento macio para treinos leves e uso diário.',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=600&fit=crop&auto=format', 'approved'
where not exists (select 1 from public.products where slug = 'tenis-nike-revolution-6');

insert into public.offers (product_id, store, url, price)
select p.id, v.store, v.url, v.price
from public.products p
join (values
  ('fritadeira-airfryer-philips-walita-ri9217', 'Amazon', '#', 399.00),
  ('fritadeira-airfryer-philips-walita-ri9217', 'Magazine Luiza', '#', 410.00),
  ('airpods-pro-2-geracao', 'Amazon', '#', 1799.00),
  ('tenis-nike-revolution-6', 'Mercado Livre', '#', 279.90)
) as v(slug, store, url, price) on v.slug = p.slug
where not exists (
  select 1 from public.offers o where o.product_id = p.id and o.store = v.store
);
