-- MOZ LOJA: proposta para revisão, NÃO EXECUTAR EM PRODUÇÃO.
-- Confirmar primeiro o modelo de administração e as permissões Data API.
create table public.marketplace_products (
 id uuid primary key default gen_random_uuid(),
 seller_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 2 and 120),
 category text not null check (category in ('Tranças e extensões','Perucas e cabelo','Produtos capilares','Unhas e manicure','Maquilhagem','Equipamentos','Mobiliário','Acessórios e descartáveis')),
 price numeric(12,2) not null check (price >= 0),
 condition text not null default 'Novo' check (condition in ('Novo','Usado')),
 province text not null, location text, seller_name text not null, contact text not null,
 image_url text, description text,
 status text not null default 'pending' check (status in ('pending','approved','rejected','paused')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index marketplace_products_public_idx on public.marketplace_products(status,created_at desc);
create index marketplace_products_category_idx on public.marketplace_products(category,province,status);
create index marketplace_products_seller_idx on public.marketplace_products(seller_id,created_at desc);
alter table public.marketplace_products enable row level security;
create policy "Public reads approved products" on public.marketplace_products for select to anon,authenticated using(status='approved');
create policy "Seller reads own products" on public.marketplace_products for select to authenticated using((select auth.uid())=seller_id);
create policy "Seller submits pending products" on public.marketplace_products for insert to authenticated with check((select auth.uid())=seller_id and status='pending');
create policy "Seller updates own products" on public.marketplace_products for update to authenticated using((select auth.uid())=seller_id and status in('pending','approved','paused')) with check((select auth.uid())=seller_id and status in('pending','approved','paused'));
create policy "Seller deletes own products" on public.marketplace_products for delete to authenticated using((select auth.uid())=seller_id);
grant select on public.marketplace_products to anon,authenticated;
grant insert,update,delete on public.marketplace_products to authenticated;
-- Admin moderation must be integrated with the existing trusted admin authorization.
-- Do not grant admin rights through user_metadata. Audit Storage policies before uploads.
