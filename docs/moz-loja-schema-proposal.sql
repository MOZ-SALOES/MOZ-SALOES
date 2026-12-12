-- MOZ LOJA: proposta para revisão, NÃO EXECUTAR EM PRODUÇÃO.
-- Usa o mecanismo administrativo já existente: private.is_admin().
-- Executar primeiro em staging e validar com contas customer, owner e admin.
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

create policy "Public reads approved products"
 on public.marketplace_products for select to anon,authenticated
 using(status='approved');

create policy "Seller reads own products"
 on public.marketplace_products for select to authenticated
 using((select auth.uid())=seller_id);

create policy "Admin manages marketplace products"
 on public.marketplace_products for all to authenticated
 using((select private.is_admin()))
 with check((select private.is_admin()));

create policy "Seller submits pending products"
 on public.marketplace_products for insert to authenticated
 with check((select auth.uid())=seller_id and status='pending');

create policy "Seller updates own products"
 on public.marketplace_products for update to authenticated
 using((select auth.uid())=seller_id)
 with check((select auth.uid())=seller_id);

create policy "Seller deletes own products"
 on public.marketplace_products for delete to authenticated
 using((select auth.uid())=seller_id);

-- Menor privilégio: vendedor pode editar os dados comerciais, mas não a identidade,
-- o estado de moderação nem os carimbos de criação/actualização.
revoke all on public.marketplace_products from anon,authenticated;
grant select on public.marketplace_products to anon,authenticated;
grant insert,delete on public.marketplace_products to authenticated;
grant update(name,category,price,condition,province,location,seller_name,contact,image_url,description,status)
 on public.marketplace_products to authenticated;

-- Defesa adicional no banco: submissões do vendedor ficam pendentes; alterações
-- a conteúdo público voltam para revisão; só private.is_admin() pode aprovar/rejeitar.
create or replace function public.guard_marketplace_product_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
 if private.is_admin() then
   new.updated_at := now();
   return new;
 end if;

 if tg_op = 'INSERT' then
   if new.seller_id is distinct from (select auth.uid()) then
     raise exception 'A seller can only submit products for their own account';
   end if;
   new.status := 'pending';
 else
   if new.seller_id is distinct from old.seller_id then
     raise exception 'Product ownership cannot be changed';
   end if;

   if row(new.name,new.category,new.price,new.condition,new.province,new.location,
          new.seller_name,new.contact,new.image_url,new.description)
      is distinct from
      row(old.name,old.category,old.price,old.condition,old.province,old.location,
          old.seller_name,old.contact,old.image_url,old.description) then
     new.status := 'pending';
   else
     new.status := old.status;
   end if;
 end if;

 new.updated_at := now();
 return new;
end;
$function$;

revoke all on function public.guard_marketplace_product_fields() from public,anon,authenticated;
drop trigger if exists guard_marketplace_product_fields_trigger on public.marketplace_products;
create trigger guard_marketplace_product_fields_trigger
 before insert or update on public.marketplace_products
 for each row execute function public.guard_marketplace_product_fields();

-- Não criar políticas de Storage para imagens até existir validação de propriedade,
-- limites de tamanho/formato e caminhos isolados por seller_id.
