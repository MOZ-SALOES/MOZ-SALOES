-- Booking counter-proposals, persistent notifications and secure Web Push subscriptions.
-- This migration is additive and is intended for the production MOZ SALÕES schema.

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  customer_phone text not null,
  appointment_date date not null check (appointment_date >= current_date),
  appointment_time time not null,
  customer_note text,
  owner_response text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.appointments
  add column if not exists proposed_appointment_date date,
  add column if not exists proposed_appointment_time time;

alter table public.appointments drop constraint if exists appointments_status_check;
alter table public.appointments
  add constraint appointments_status_check
  check (status in ('pending','reschedule_proposed','accepted','rejected','cancelled','completed'));

create index if not exists appointments_customer_date_idx
  on public.appointments(customer_id, appointment_date desc, appointment_time);
create index if not exists appointments_salon_date_idx
  on public.appointments(salon_id, appointment_date, appointment_time);
create index if not exists appointments_salon_actionable_date_idx
  on public.appointments(salon_id, appointment_date, appointment_time)
  where status in ('pending','reschedule_proposed');

alter table public.appointments enable row level security;

drop policy if exists appointments_customer_create on public.appointments;
create policy appointments_customer_create on public.appointments for insert to authenticated
  with check (
    customer_id=(select auth.uid())
    and exists(select 1 from public.salons s where s.id=salon_id and s.status='active')
    and (service_id is null or exists(
      select 1 from public.services sv
      where sv.id=service_id and sv.salon_id=salon_id and sv.active=true
    ))
    and status='pending'
  );

drop policy if exists appointments_customer_read on public.appointments;
create policy appointments_customer_read on public.appointments for select to authenticated
  using (customer_id=(select auth.uid()));

drop policy if exists appointments_owner_read on public.appointments;
create policy appointments_owner_read on public.appointments for select to authenticated
  using (exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())));

drop policy if exists appointments_admin_read on public.appointments;
create policy appointments_admin_read on public.appointments for select to authenticated
  using ((select private.is_admin()));

drop policy if exists appointments_owner_decide on public.appointments;
create policy appointments_owner_decide on public.appointments for update to authenticated
  using (
    status='pending' and exists(
      select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())
    )
  )
  with check (
    status in ('accepted','rejected','reschedule_proposed') and exists(
      select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid())
    )
  );

drop policy if exists appointments_customer_answer_proposal on public.appointments;
create policy appointments_customer_answer_proposal on public.appointments for update to authenticated
  using (customer_id=(select auth.uid()) and status='reschedule_proposed')
  with check (customer_id=(select auth.uid()) and status in ('accepted','rejected'));

revoke update on public.appointments from anon, public, authenticated;
grant select, insert on public.appointments to authenticated;
grant update (status, owner_response, appointment_date, appointment_time, proposed_appointment_date, proposed_appointment_time)
  on public.appointments to authenticated;

create or replace function private.guard_appointment_reschedule()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_owner_id uuid;
begin
  if auth.uid() is null then
    return new;
  end if;

  if row(new.salon_id,new.service_id,new.customer_id,new.customer_phone,new.customer_note,new.created_at)
     is distinct from
     row(old.salon_id,old.service_id,old.customer_id,old.customer_phone,old.customer_note,old.created_at) then
    raise exception 'Os dados principais da marcação não podem ser alterados.';
  end if;

  select s.owner_id into v_owner_id from public.salons s where s.id=old.salon_id;

  if auth.uid()=v_owner_id then
    if old.status<>'pending' or new.status not in ('accepted','rejected','reschedule_proposed') then
      raise exception 'O proprietário só pode responder a pedidos pendentes.';
    end if;
    if new.appointment_date is distinct from old.appointment_date
       or new.appointment_time is distinct from old.appointment_time then
      raise exception 'O horário original deve permanecer intacto até o cliente aceitar a proposta.';
    end if;
    if new.status='reschedule_proposed' then
      if new.proposed_appointment_date is null or new.proposed_appointment_time is null
         or new.proposed_appointment_date<current_date then
        raise exception 'Indica uma data e hora alternativas válidas.';
      end if;
    elsif new.proposed_appointment_date is not null or new.proposed_appointment_time is not null then
      raise exception 'Uma resposta directa não pode conter uma proposta pendente.';
    end if;
  elsif auth.uid()=old.customer_id then
    if old.status<>'reschedule_proposed' or new.status not in ('accepted','rejected') then
      raise exception 'Só podes responder a uma proposta de novo horário.';
    end if;
    if new.owner_response is distinct from old.owner_response then
      raise exception 'A resposta do proprietário não pode ser alterada pelo cliente.';
    end if;
    if new.status='accepted' then
      if old.proposed_appointment_date is null or old.proposed_appointment_time is null
         or new.appointment_date is distinct from old.proposed_appointment_date
         or new.appointment_time is distinct from old.proposed_appointment_time then
        raise exception 'A marcação deve usar exactamente o horário proposto pelo salão.';
      end if;
    else
      if new.appointment_date is distinct from old.appointment_date
         or new.appointment_time is distinct from old.appointment_time then
        raise exception 'A recusa da proposta não pode alterar o horário original.';
      end if;
    end if;
    if new.proposed_appointment_date is not null or new.proposed_appointment_time is not null then
      raise exception 'A proposta deve ser encerrada após a resposta do cliente.';
    end if;
  else
    raise exception 'Sem autorização para alterar esta marcação.';
  end if;

  return new;
end;
$function$;

revoke all on function private.guard_appointment_reschedule() from public, anon, authenticated;
drop trigger if exists appointments_guard_reschedule on public.appointments;
create trigger appointments_guard_reschedule
  before update on public.appointments
  for each row execute function private.guard_appointment_reschedule();

create or replace function private.appointments_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;
revoke all on function private.appointments_touch_updated_at() from public, anon, authenticated;
drop trigger if exists appointments_touch_updated_at on public.appointments;
create trigger appointments_touch_updated_at before update on public.appointments
  for each row execute function private.appointments_touch_updated_at();

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  disabled_at timestamptz,
  constraint push_subscriptions_endpoint_length check (char_length(endpoint) between 20 and 2048),
  constraint push_subscriptions_p256dh_length check (char_length(p256dh) between 20 and 256),
  constraint push_subscriptions_auth_length check (char_length(auth) between 8 and 128)
);

create unique index if not exists push_subscriptions_endpoint_unique_idx
  on public.push_subscriptions(endpoint);
create index if not exists push_subscriptions_active_user_idx
  on public.push_subscriptions(user_id,last_seen_at desc) where disabled_at is null;
alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from anon, public;
revoke insert, update, delete on table public.push_subscriptions from authenticated;
grant select on table public.push_subscriptions to authenticated;
drop policy if exists push_subscriptions_select_own on public.push_subscriptions;
create policy push_subscriptions_select_own on public.push_subscriptions for select to authenticated
  using ((select auth.uid())=user_id);
drop policy if exists push_subscriptions_insert_own on public.push_subscriptions;
drop policy if exists push_subscriptions_update_own on public.push_subscriptions;
drop policy if exists push_subscriptions_delete_own on public.push_subscriptions;

create or replace function private.notify_appointment_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner_id uuid;
  v_salon_name text;
  v_when text;
  v_proposed_when text;
begin
  select s.owner_id,s.name into v_owner_id,v_salon_name
    from public.salons s where s.id=new.salon_id;
  if v_owner_id is null then return new; end if;

  v_when:=to_char(new.appointment_date,'DD/MM/YYYY')||' às '||to_char(new.appointment_time,'HH24:MI');
  if new.proposed_appointment_date is not null and new.proposed_appointment_time is not null then
    v_proposed_when:=to_char(new.proposed_appointment_date,'DD/MM/YYYY')||' às '||to_char(new.proposed_appointment_time,'HH24:MI');
  else
    v_proposed_when:=null;
  end if;

  if tg_op='INSERT' and new.status='pending' then
    insert into public.user_notifications(recipient_id,notification_type,title,message,entity_type,entity_id,metadata)
    values(new.customer_id,'appointment_submitted','Pedido de marcação enviado',
      'O teu pedido para '||v_salon_name||' em '||v_when||' foi enviado e aguarda resposta.',
      'appointment',new.id,jsonb_build_object('appointment_id',new.id,'status','pending'));
    if v_owner_id is distinct from new.customer_id then
      insert into public.user_notifications(recipient_id,notification_type,title,message,entity_type,entity_id,metadata)
      values(v_owner_id,'appointment_new','Nova marcação recebida',
        'Recebeste um pedido para '||v_salon_name||' em '||v_when||'.',
        'appointment',new.id,jsonb_build_object('appointment_id',new.id,'status','pending'));
    end if;
    insert into public.admin_notifications(recipient_id,notification_type,title,message,actor_id,entity_type,entity_id,metadata)
    select p.id,'appointment_new','Nova marcação no MOZ SALÕES',
      'Foi recebido um pedido de atendimento para '||v_salon_name||' em '||v_when||'.',
      new.customer_id,'appointment',new.id,jsonb_build_object('appointment_id',new.id)
    from public.profiles p where p.role='admin';
  elsif tg_op='UPDATE' and new.status is distinct from old.status then
    if new.status='reschedule_proposed' then
      insert into public.user_notifications(recipient_id,notification_type,title,message,entity_type,entity_id,metadata)
      values(new.customer_id,'appointment_reschedule_proposed','O salão propôs outro horário',
        'O salão '||v_salon_name||' propõe '||coalesce(v_proposed_when,'um novo horário')||'. Abre as tuas marcações para aceitar ou recusar.',
        'appointment',new.id,jsonb_build_object('appointment_id',new.id,'status',new.status,
          'proposed_date',new.proposed_appointment_date,'proposed_time',new.proposed_appointment_time));
    elsif old.status='reschedule_proposed' and new.status in ('accepted','rejected') then
      insert into public.user_notifications(recipient_id,notification_type,title,message,entity_type,entity_id,metadata)
      values(v_owner_id,case when new.status='accepted' then 'appointment_accepted' else 'appointment_rejected' end,
        case when new.status='accepted' then 'Cliente aceitou o novo horário' else 'Cliente recusou o novo horário' end,
        case when new.status='accepted' then 'O cliente aceitou a proposta para '||v_when||'.'
             else 'O cliente não aceitou a proposta de novo horário para '||v_salon_name||'.' end,
        'appointment',new.id,jsonb_build_object('appointment_id',new.id,'status',new.status));
    elsif new.status in ('accepted','rejected') and new.customer_id is not null then
      insert into public.user_notifications(recipient_id,notification_type,title,message,entity_type,entity_id,metadata)
      values(new.customer_id,case when new.status='accepted' then 'appointment_accepted' else 'appointment_rejected' end,
        case when new.status='accepted' then 'Marcação aceite' else 'Marcação recusada' end,
        case when new.status='accepted' then 'O teu pedido em '||v_salon_name||' para '||v_when||' foi aceite.'
             else 'O teu pedido em '||v_salon_name||' para '||v_when||' foi recusado.' end,
        'appointment',new.id,jsonb_build_object('appointment_id',new.id,'status',new.status));
    end if;

    insert into public.admin_notifications(recipient_id,notification_type,title,message,actor_id,entity_type,entity_id,metadata)
    select p.id,
      case when new.status='reschedule_proposed' then 'appointment_reschedule_proposed'
           when new.status='accepted' then 'appointment_accepted' else 'appointment_rejected' end,
      case when new.status='reschedule_proposed' then 'Novo horário proposto'
           when new.status='accepted' then 'Marcação aceite' else 'Marcação recusada' end,
      'A marcação para '||v_salon_name||' foi actualizada. Estado: '||new.status||'.',
      coalesce(auth.uid(),v_owner_id),'appointment',new.id,
      jsonb_build_object('appointment_id',new.id,'status',new.status)
    from public.profiles p where p.role='admin';
  end if;
  return new;
end;
$function$;

revoke all on function private.notify_appointment_participants() from public, anon, authenticated;
drop trigger if exists notify_appointment_participants on public.appointments;
create trigger notify_appointment_participants
  after insert or update of status on public.appointments
  for each row execute function private.notify_appointment_participants();

alter table public.admin_notifications
  drop constraint if exists admin_notifications_notification_type_check;
alter table public.admin_notifications
  add constraint admin_notifications_notification_type_check
  check (notification_type = any (array[
    'user_registered'::text,'salon_registered'::text,'service_added'::text,
    'appointment_new'::text,'appointment_accepted'::text,'appointment_rejected'::text,
    'appointment_reschedule_proposed'::text
  ]));

comment on column public.appointments.proposed_appointment_date is
  'Alternative date suggested by the salon; not confirmed until the customer accepts.';
comment on column public.appointments.proposed_appointment_time is
  'Alternative time suggested by the salon; not confirmed until the customer accepts.';
