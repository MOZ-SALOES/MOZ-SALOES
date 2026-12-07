create or replace function private.mark_profile_as_owner_after_salon_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set role = 'owner',
         updated_at = now()
   where id = new.owner_id
     and role = 'customer';
  return new;
end;
$$;

drop trigger if exists salons_mark_owner_profile on public.salons;
create trigger salons_mark_owner_profile
after insert on public.salons
for each row
execute function private.mark_profile_as_owner_after_salon_insert();

update public.profiles p
   set role = 'owner',
       updated_at = now()
 where p.role = 'customer'
   and exists (select 1 from public.salons s where s.owner_id = p.id);