-- MOZ EMPREGO: vagas e candidaturas privadas, separadas de reservas e promoções.
create table if not exists public.beauty_job_listings (
 id uuid primary key default gen_random_uuid(),
 salon_id uuid not null references public.salons(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 5 and 120),
 description text not null check (char_length(trim(description)) between 30 and 5000),
 requirements text check (requirements is null or char_length(requirements)<=1500),
 category text not null check (category in ('Cabeleireiro/a','Trancista','Barbeiro/a','Manicure','Pedicure','Maquilhador/a','Esteticista','Recepcionista','Gestor/a de salão','Formador/a','Outro')),
 work_type text not null check (work_type in ('Tempo inteiro','Tempo parcial','Por comissão','Temporário','Estágio','Freelance')),
 province text not null check (province in ('Cabo Delgado','Gaza','Inhambane','Manica','Maputo Cidade','Maputo Província','Nampula','Niassa','Sofala','Tete','Zambézia')),
 district text not null check (char_length(trim(district)) between 2 and 100),
 neighborhood text check (neighborhood is null or char_length(neighborhood)<=100),
 salary_mzn numeric(12,2) check (salary_mzn is null or salary_mzn>=0),
 vacancies integer not null default 1 check (vacancies between 1 and 100),
 application_deadline date,
 status text not null default 'pending' check (status in ('pending','active','paused','closed','rejected')),
 moderation_note text,
 reviewed_by uuid references public.profiles(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists beauty_job_public_search_idx on public.beauty_job_listings(status,province,category,work_type,created_at desc);
create index if not exists beauty_job_owner_idx on public.beauty_job_listings(salon_id,created_at desc);
alter table public.beauty_job_listings enable row level security;
grant select on public.beauty_job_listings to anon,authenticated;
grant insert on public.beauty_job_listings to authenticated;
grant update on public.beauty_job_listings to authenticated;

-- Column-level safeguards: owners may manage their vacancy but cannot self-approve it.
create or replace function private.guard_beauty_job_listing_update()
returns trigger language plpgsql security invoker set search_path = ''
as $guard$
begin
 if not (select private.is_admin()) and exists (
   select 1 from public.salons s where s.id=old.salon_id and s.owner_id=(select auth.uid())
 ) then
   if new.reviewed_by is distinct from old.reviewed_by
      or new.reviewed_at is distinct from old.reviewed_at
      or new.moderation_note is distinct from old.moderation_note then
     raise exception 'Only administrators may change moderation fields';
   end if;
   if new.status is distinct from old.status and not (
     (old.status='active' and new.status in ('paused','closed'))
     or (old.status='paused' and new.status in ('active','closed'))
     or (old.status='closed' and new.status='active')
   ) then
     raise exception 'Invalid vacancy status transition';
   end if;
 end if;
 return new;
end;
$guard$;
revoke all on function private.guard_beauty_job_listing_update() from public,anon,authenticated;
drop trigger if exists guard_beauty_job_listing_update on public.beauty_job_listings;
create trigger guard_beauty_job_listing_update before update on public.beauty_job_listings
for each row execute function private.guard_beauty_job_listing_update();

create policy beauty_job_public_read on public.beauty_job_listings for select to anon,authenticated using (status='active' and exists(select 1 from public.salons s where s.id=salon_id and s.status='active'));
create policy beauty_job_owner_read on public.beauty_job_listings for select to authenticated using (exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())));
create policy beauty_job_admin_read on public.beauty_job_listings for select to authenticated using ((select private.is_admin()));
create policy beauty_job_owner_insert on public.beauty_job_listings for insert to authenticated with check (status='pending' and reviewed_by is null and reviewed_at is null and moderation_note is null and exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active'));
create policy beauty_job_owner_update on public.beauty_job_listings for update to authenticated using (exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())) and status in ('pending','active','paused','closed')) with check (exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())) and status in ('pending','active','paused','closed'));
create policy beauty_job_admin_update on public.beauty_job_listings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create table if not exists public.beauty_job_applications (
 id uuid primary key default gen_random_uuid(),
 job_id uuid not null references public.beauty_job_listings(id) on delete cascade,
 applicant_id uuid not null references public.profiles(id) on delete cascade,
 applicant_name text not null check (char_length(trim(applicant_name)) between 3 and 120),
 contact_phone text not null default '' check (char_length(contact_phone)<=40),
 cover_letter text not null default '' check (char_length(cover_letter)<=2500),
 portfolio_url text check (portfolio_url is null or (char_length(portfolio_url)<=500 and portfolio_url ~* '^https?://')),
 status text not null default 'received' check (status in ('received','reviewing','shortlisted','accepted','rejected')),
 employer_note text check (employer_note is null or char_length(employer_note)<=1000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(job_id,applicant_id)
);
create index if not exists beauty_job_applicant_idx on public.beauty_job_applications(applicant_id,created_at desc);
create index if not exists beauty_job_application_job_idx on public.beauty_job_applications(job_id,created_at desc);
alter table public.beauty_job_applications enable row level security;
grant select,insert on public.beauty_job_applications to authenticated;
grant update(status,employer_note,updated_at) on public.beauty_job_applications to authenticated;
create policy beauty_job_application_insert on public.beauty_job_applications for insert to authenticated with check (applicant_id=(select auth.uid()) and status='received' and exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and j.status='active' and s.status='active' and (j.application_deadline is null or j.application_deadline>=current_date)));
create policy beauty_job_application_applicant_read on public.beauty_job_applications for select to authenticated using (applicant_id=(select auth.uid()));
create policy beauty_job_application_employer_read on public.beauty_job_applications for select to authenticated using (exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid())));
create policy beauty_job_application_employer_update on public.beauty_job_applications for update to authenticated using (exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid()))) with check (exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid())));
create policy beauty_job_application_admin_read on public.beauty_job_applications for select to authenticated using ((select private.is_admin()));
create policy beauty_job_application_admin_update on public.beauty_job_applications for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
