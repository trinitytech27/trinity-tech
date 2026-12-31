-- One-off New Year 2027 launch mailing. No addresses, message content or
-- dispatch credentials are seeded here. Only the database administrator may
-- create reviewed schedule rows; the application service role can claim and
-- resolve them, but cannot insert, change the approved payload, or retry.
create table public.studio_launch_mail_batches (
  id uuid primary key default gen_random_uuid(),
  due_at timestamptz not null unique check (due_at in (
    timestamptz '2026-12-31 18:30:00+00', timestamptz '2026-12-31 23:00:00+00'
  )),
  sender_email text not null check (sender_email = 'trinitytech27@gmail.com'),
  token_sha256 text not null unique check (token_sha256 ~ '^[0-9a-f]{64}$'),
  recipient_count smallint not null check (recipient_count between 1 and 20),
  created_at timestamptz not null default clock_timestamp(),
  claimed_at timestamptz check (claimed_at is null or
    (claimed_at >= due_at and claimed_at < due_at + interval '90 seconds'))
);

create table public.studio_launch_mail_recipients (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.studio_launch_mail_batches(id) on delete restrict,
  recipient_address text not null check (char_length(recipient_address) <= 254 and recipient_address ~ '^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,63}$'),
  subject text not null check (char_length(subject) between 1 and 180 and subject !~ '[[:cntrl:]]'),
  body_text text not null check (char_length(body_text) between 1 and 12000),
  body_html text check (body_html is null or char_length(body_html) between 1 and 32768),
  status text not null default 'pending' check (status in ('pending','claimed','accepted','rejected','uncertain','expired')),
  claimed_at timestamptz,
  resolved_at timestamptz,
  provider_message_id text check (provider_message_id is null or
    (char_length(provider_message_id) between 1 and 254 and provider_message_id !~ '[[:cntrl:]]')),
  unique (recipient_address), -- no recipient can appear in both launch batches
  check (
    (status = 'pending' and claimed_at is null and resolved_at is null and provider_message_id is null)
    or (status = 'claimed' and claimed_at is not null and resolved_at is null and provider_message_id is null)
    or (status in ('accepted','rejected','uncertain','expired') and claimed_at is not null and resolved_at is not null
      and resolved_at >= claimed_at and (status = 'accepted' or provider_message_id is null))
  )
);

alter table public.studio_launch_mail_batches enable row level security;
alter table public.studio_launch_mail_recipients enable row level security;
revoke all on public.studio_launch_mail_batches, public.studio_launch_mail_recipients from public, anon, authenticated, service_role;
grant select on public.studio_launch_mail_batches, public.studio_launch_mail_recipients to service_role;
grant update (claimed_at) on public.studio_launch_mail_batches to service_role;
grant update (status, claimed_at, resolved_at, provider_message_id) on public.studio_launch_mail_recipients to service_role;

-- A time-injectable implementation is kept in a non-exposed schema so the
-- isolated database test can exercise exact boundaries. The exposed service-
-- only wrapper below ALWAYS supplies the database server's clock.
create schema studio_launch_private;
revoke all on schema studio_launch_private from public, anon, authenticated;
grant usage on schema studio_launch_private to service_role;

-- Prevent accidental re-arming even through direct service-role updates.
-- PostgreSQL administrator may still cancel an unclaimed schedule by
-- deleting it before the due window (there is intentionally no HTTP route).
create function studio_launch_private.guard_batch_update()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if old.claimed_at is not null and new is distinct from old then
    raise exception 'A claimed launch batch cannot be modified';
  end if;
  return new;
end
$$;

create function studio_launch_private.guard_recipient_update()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if old.status = 'pending' then
    if new.status not in ('pending','claimed') then
      raise exception 'Launch recipient must first be claimed';
    end if;
  elsif old.status = 'claimed' then
    if new.status not in ('accepted','rejected','uncertain','expired')
        or new.claimed_at is distinct from old.claimed_at
        or new.recipient_address is distinct from old.recipient_address
        or new.subject is distinct from old.subject
        or new.body_text is distinct from old.body_text
        or new.body_html is distinct from old.body_html
        or new.batch_id is distinct from old.batch_id then
      raise exception 'A claimed launch recipient can only be resolved once';
    end if;
  elsif new is distinct from old then
    raise exception 'Resolved launch recipients cannot be re-armed';
  end if;
  return new;
end
$$;
create trigger launch_batch_monotonic before update on public.studio_launch_mail_batches
  for each row execute function studio_launch_private.guard_batch_update();
create trigger launch_recipient_monotonic before update on public.studio_launch_mail_recipients
  for each row execute function studio_launch_private.guard_recipient_update();
revoke all on function studio_launch_private.guard_batch_update() from public, anon, authenticated, service_role;
revoke all on function studio_launch_private.guard_recipient_update() from public, anon, authenticated, service_role;

create function studio_launch_private.claim_at(p_token_hash text, p_sender text, p_now timestamptz)
returns table (
  recipient_id uuid, recipient_address text, subject text, body_text text, body_html text, send_due_at timestamptz
)
language sql security invoker set search_path = ''
as $$
  with batch as (
    update public.studio_launch_mail_batches b
       set claimed_at = p_now
     where b.token_sha256 = p_token_hash
       and p_token_hash ~ '^[0-9a-f]{64}$'
       and b.sender_email = p_sender
       and b.claimed_at is null
       and p_now >= b.due_at and p_now < b.due_at + interval '90 seconds'
       and b.recipient_count = (select count(*) from public.studio_launch_mail_recipients r where r.batch_id = b.id and r.status = 'pending')
       and b.recipient_count = (select count(*) from public.studio_launch_mail_recipients r where r.batch_id = b.id)
    returning b.id, b.due_at
  )
  update public.studio_launch_mail_recipients r
     set status = 'claimed', claimed_at = p_now
    from batch b
   where r.batch_id = b.id and r.status = 'pending'
  returning r.id, r.recipient_address, r.subject, r.body_text, r.body_html, b.due_at
$$;

create function public.studio_claim_launch_mail(p_token_hash text, p_sender text)
returns table (
  recipient_id uuid, recipient_address text, subject text, body_text text, body_html text, send_due_at timestamptz
)
language sql security invoker set search_path = ''
as $$
  select * from studio_launch_private.claim_at(p_token_hash, p_sender, clock_timestamp())
$$;

create function public.studio_resolve_launch_mail(p_recipient_id uuid, p_status text, p_provider_message_id text default null)
returns boolean
language sql security invoker set search_path = ''
as $$
  with updated as (
    update public.studio_launch_mail_recipients r
       set status = p_status, resolved_at = greatest(clock_timestamp(), r.claimed_at),
           provider_message_id = case when p_status = 'accepted' then p_provider_message_id else null end
     where r.id = p_recipient_id and r.status = 'claimed'
       and p_status in ('accepted','rejected','uncertain','expired')
    returning r.id
  )
  select exists(select 1 from updated)
$$;

-- Status intentionally omits addresses, subject/body, sender and token hash.
create function public.studio_launch_mail_status()
returns table (
  due_at timestamptz, window_state text, expected integer, pending integer, claimed integer,
  accepted integer, rejected integer, uncertain integer, expired integer
)
language sql stable security invoker set search_path = ''
as $$
  select b.due_at,
         case when b.claimed_at is not null then 'claimed'
              when clock_timestamp() >= b.due_at + interval '90 seconds' then 'missed'
              when clock_timestamp() >= b.due_at then 'due'
              else 'scheduled' end,
         b.recipient_count::integer,
         count(*) filter (where r.status = 'pending')::integer,
         count(*) filter (where r.status = 'claimed')::integer,
         count(*) filter (where r.status = 'accepted')::integer,
         count(*) filter (where r.status = 'rejected')::integer,
         count(*) filter (where r.status = 'uncertain')::integer,
         count(*) filter (where r.status = 'expired')::integer
    from public.studio_launch_mail_batches b
    left join public.studio_launch_mail_recipients r on r.batch_id = b.id
   group by b.id, b.due_at, b.claimed_at, b.recipient_count
   order by b.due_at
$$;

revoke all on function studio_launch_private.claim_at(text,text,timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.studio_claim_launch_mail(text,text) from public, anon, authenticated, service_role;
revoke all on function public.studio_resolve_launch_mail(uuid,text,text) from public, anon, authenticated, service_role;
revoke all on function public.studio_launch_mail_status() from public, anon, authenticated, service_role;
grant execute on function studio_launch_private.claim_at(text,text,timestamptz) to service_role;
grant execute on function public.studio_claim_launch_mail(text,text) to service_role;
grant execute on function public.studio_resolve_launch_mail(uuid,text,text) to service_role;
grant execute on function public.studio_launch_mail_status() to service_role;
