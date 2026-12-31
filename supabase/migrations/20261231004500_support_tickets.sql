
-- Support recovery queue. No public reads or updates; endpoint inserts via the server service role.
create table public.studio_support_tickets (
  reference text primary key check (reference ~ '^TS-[A-F0-9]{32}$'),
  contact_email text not null check (char_length(contact_email) between 3 and 254),
  remembered_email text not null default '' check (char_length(remembered_email)<=254),
  remembered_tracking_id text not null default '' check (char_length(remembered_tracking_id)<=80),
  context text not null default '' check (char_length(context)<=500),
  status text not null default 'open' check (status in ('open','reviewing','resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.studio_support_tickets enable row level security;
revoke all on public.studio_support_tickets from public, anon, authenticated;
grant select, insert on public.studio_support_tickets to service_role;
grant select on public.studio_support_tickets to authenticated;
grant update (status,updated_at) on public.studio_support_tickets to authenticated;
create policy support_owner_read on public.studio_support_tickets for select to authenticated using ((select studio_private.owner_unlocked()));
create policy support_owner_status on public.studio_support_tickets for update to authenticated using ((select studio_private.owner_unlocked())) with check ((select studio_private.owner_unlocked()));
create index studio_support_status_created on public.studio_support_tickets(status,created_at desc);
