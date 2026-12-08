begin;

create table if not exists public.moz_partner_proposals (
 id uuid primary key default gen_random_uuid(),
 organization text not null check (char_length(btrim(organization)) between 2 and 120),
 organization_type text not null check (char_length(btrim(organization_type)) between 2 and 100),
 contact_name text not null check (char_length(btrim(contact_name)) between 2 and 100),
 contact_email text not null check (contact_email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'),
 contact_phone text,
 province text,
 interest_area text not null check (char_length(btrim(interest_area)) between 2 and 120),
 contribution_type text,
 proposal text not null check (char_length(btrim(proposal)) between 20 and 2500),
 status text not null default 'received' check (status in ('received','reviewing','meeting','approved','rejected','closed')),
 internal_notes text,
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create index if not exists moz_partner_proposals_created_idx
 on public.moz_partner_proposals (created_at desc);
create index if not exists moz_partner_proposals_email_created_idx
 on public.moz_partner_proposals (lower(contact_email), created_at desc);

create table if not exists public.moz_impact_projects (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(btrim(title)) between 3 and 140),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 focus_area text not null check (char_length(btrim(focus_area)) between 2 and 100),
 summary text not null check (char_length(btrim(summary)) between 20 and 600),
 target_group text,
 province text,
 support_needed text,
 goals text,
 start_date date,
 end_date date,
 budget_mzn numeric(14,2) check (budget_mzn is null or budget_mzn >= 0),
 results text,
 status text not null default 'draft' check (status in ('draft','open','active','completed','paused')),
 is_public boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (start_date is null or end_date is null or end_date >= start_date)
);

create index if not exists moz_impact_projects_public_idx
 on public.moz_impact_projects (is_public, status, created_at desc);

create table if not exists public.moz_partners (
 id uuid primary key default gen_random_uuid(),
 organization text not null check (char_length(btrim(organization)) between 2 and 140),
 sector text not null check (char_length(btrim(sector)) between 2 and 100),
 partnership_type text,
 description text not null check (char_length(btrim(description)) between 15 and 600),
 website_url text check (website_url is null or website_url ~* '^https://'),
 logo_url text check (logo_url is null or logo_url ~* '^https://'),
 status text not null default 'pending' check (status in ('pending','active','inactive')),
 is_public boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create index if not exists moz_partners_public_idx
 on public.moz_partners (is_public, status, organization);

create or replace function private.enforce_moz_partner_proposal_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
 if exists (
  select 1
  from public.moz_partner_proposals p
  where lower(p.contact_email) = lower(new.contact_email)
    and p.created_at > now() - interval '2 minutes'
 ) then
  raise exception 'Já recebemos uma proposta recente deste email. Aguarde dois minutos antes de tentar novamente.'
   using errcode = 'P0001';
 end if;
 return new;
end;
$$;

revoke all on function private.enforce_moz_partner_proposal_rate_limit() from public;
drop trigger if exists moz_partner_proposals_rate_limit on public.moz_partner_proposals;
create trigger moz_partner_proposals_rate_limit
 before insert on public.moz_partner_proposals
 for each row execute function private.enforce_moz_partner_proposal_rate_limit();

alter table public.moz_partner_proposals enable row level security;
alter table public.moz_impact_projects enable row level security;
alter table public.moz_partners enable row level security;

revoke all on table public.moz_partner_proposals from public, anon, authenticated;
revoke all on table public.moz_impact_projects from public, anon, authenticated;
revoke all on table public.moz_partners from public, anon, authenticated;

grant insert (
 organization, organization_type, contact_name, contact_email, contact_phone,
 province, interest_area, contribution_type, proposal
) on table public.moz_partner_proposals to anon, authenticated;
grant select, update, delete on table public.moz_partner_proposals to authenticated;

grant select on table public.moz_impact_projects to anon, authenticated;
grant insert, update, delete on table public.moz_impact_projects to authenticated;

grant select on table public.moz_partners to anon, authenticated;
grant insert, update, delete on table public.moz_partners to authenticated;

drop policy if exists moz_partner_proposals_public_insert on public.moz_partner_proposals;
create policy moz_partner_proposals_public_insert
 on public.moz_partner_proposals for insert to anon, authenticated
 with check (
  status = 'received'
  and internal_notes is null
  and char_length(btrim(organization)) between 2 and 120
  and char_length(btrim(proposal)) between 20 and 2500
 );

drop policy if exists moz_partner_proposals_admin_select on public.moz_partner_proposals;
create policy moz_partner_proposals_admin_select
 on public.moz_partner_proposals for select to authenticated
 using ((select private.is_admin()));

drop policy if exists moz_partner_proposals_admin_update on public.moz_partner_proposals;
create policy moz_partner_proposals_admin_update
 on public.moz_partner_proposals for update to authenticated
 using ((select private.is_admin()))
 with check ((select private.is_admin()));

drop policy if exists moz_partner_proposals_admin_delete on public.moz_partner_proposals;
create policy moz_partner_proposals_admin_delete
 on public.moz_partner_proposals for delete to authenticated
 using ((select private.is_admin()));

drop policy if exists moz_impact_projects_public_select on public.moz_impact_projects;
create policy moz_impact_projects_public_select
 on public.moz_impact_projects for select to anon, authenticated
 using (is_public = true and status in ('open','active','completed'));

drop policy if exists moz_impact_projects_admin_select on public.moz_impact_projects;
create policy moz_impact_projects_admin_select
 on public.moz_impact_projects for select to authenticated
 using ((select private.is_admin()));

drop policy if exists moz_impact_projects_admin_insert on public.moz_impact_projects;
create policy moz_impact_projects_admin_insert
 on public.moz_impact_projects for insert to authenticated
 with check ((select private.is_admin()));

drop policy if exists moz_impact_projects_admin_update on public.moz_impact_projects;
create policy moz_impact_projects_admin_update
 on public.moz_impact_projects for update to authenticated
 using ((select private.is_admin()))
 with check ((select private.is_admin()));

drop policy if exists moz_impact_projects_admin_delete on public.moz_impact_projects;
create policy moz_impact_projects_admin_delete
 on public.moz_impact_projects for delete to authenticated
 using ((select private.is_admin()));

drop policy if exists moz_partners_public_select on public.moz_partners;
create policy moz_partners_public_select
 on public.moz_partners for select to anon, authenticated
 using (is_public = true and status = 'active');

drop policy if exists moz_partners_admin_select on public.moz_partners;
create policy moz_partners_admin_select
 on public.moz_partners for select to authenticated
 using ((select private.is_admin()));

drop policy if exists moz_partners_admin_insert on public.moz_partners;
create policy moz_partners_admin_insert
 on public.moz_partners for insert to authenticated
 with check ((select private.is_admin()));

drop policy if exists moz_partners_admin_update on public.moz_partners;
create policy moz_partners_admin_update
 on public.moz_partners for update to authenticated
 using ((select private.is_admin()))
 with check ((select private.is_admin()));

drop policy if exists moz_partners_admin_delete on public.moz_partners;
create policy moz_partners_admin_delete
 on public.moz_partners for delete to authenticated
 using ((select private.is_admin()));

commit;
