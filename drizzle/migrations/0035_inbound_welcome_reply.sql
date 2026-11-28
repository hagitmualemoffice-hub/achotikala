-- lovable-cron-fallback-reviewed: an incoming email is not a database event, and Gmail push notifications need a Google Cloud project the mailbox connector does not expose, so a scheduled mailbox check is the only available trigger; 48 runs/day keeps the welcome reply inside 30 minutes.
create table if not exists public.inbound_welcome_replies (
  message_id text primary key,
  thread_id text,
  sender_email text not null,
  replied_at timestamptz not null default now()
);

create index if not exists inbound_welcome_replies_thread_idx
  on public.inbound_welcome_replies (thread_id);
create index if not exists inbound_welcome_replies_sender_idx
  on public.inbound_welcome_replies (sender_email, replied_at desc);

revoke all on table public.inbound_welcome_replies from anon, authenticated;
grant select on table public.inbound_welcome_replies to authenticated;
grant all on table public.inbound_welcome_replies to service_role;

alter table public.inbound_welcome_replies enable row level security;

create policy "admins read welcome replies" on public.inbound_welcome_replies
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

select cron.unschedule('inbound-welcome-reply')
where exists (select 1 from cron.job where jobname = 'inbound-welcome-reply');

select cron.schedule(
  'inbound-welcome-reply',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := 'https://fwwgvmkksdcrysddyiur.supabase.co/functions/v1/inbound-welcome-reply',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  ) as request_id;
  $$
);
