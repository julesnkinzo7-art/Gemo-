-- Gemo: private seven-day routine reminders and scheduled email delivery.
-- Resend credentials are intentionally not stored in source control.
-- Add Vault secrets named resend_api_key and resend_from_email in the Supabase Dashboard.

create extension if not exists supabase_vault with schema vault;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;

create table if not exists public.routine_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  project_title text not null default 'Mon projet',
  routine jsonb not null check (jsonb_typeof(routine) = 'array' and jsonb_array_length(routine) between 1 and 14),
  timezone text not null default 'Africa/Kinshasa',
  send_time time without time zone not null default time '08:00',
  started_on date not null default current_date,
  last_sent_on date,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.routine_reminders enable row level security;
grant select, insert, update, delete on public.routine_reminders to authenticated;

drop policy if exists "Users can view own routine reminders" on public.routine_reminders;
drop policy if exists "Users can create own routine reminders" on public.routine_reminders;
drop policy if exists "Users can update own routine reminders" on public.routine_reminders;
drop policy if exists "Users can delete own routine reminders" on public.routine_reminders;

create policy "Users can view own routine reminders"
  on public.routine_reminders for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create own routine reminders"
  on public.routine_reminders for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update own routine reminders"
  on public.routine_reminders for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete own routine reminders"
  on public.routine_reminders for delete to authenticated
  using ((select auth.uid()) = user_id);

-- This RPC is callable only by service_role. It is used by the scheduled
-- Edge Function to read the cron token and Resend settings from Vault.
create or replace function public.get_gemo_mail_config()
returns jsonb
language sql
security definer
set search_path = pg_catalog, vault
as $function$
  select coalesce(jsonb_object_agg(d.name, d.decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets d
  where d.name in ('gemo_cron_secret', 'resend_api_key', 'resend_from_email');
$function$;

revoke all on function public.get_gemo_mail_config() from public;
revoke all on function public.get_gemo_mail_config() from anon, authenticated;
grant execute on function public.get_gemo_mail_config() to service_role;

-- Create a random cron token once. It remains encrypted in Supabase Vault.
do $block$
begin
  if not exists (select 1 from vault.secrets where name = 'gemo_cron_secret') then
    perform vault.create_secret(
      encode(gen_random_bytes(32), 'hex'),
      'gemo_cron_secret',
      'Private authentication token for Gemo daily routine email cron'
    );
  end if;
end
$block$;

-- Check for due routines every five minutes. The Edge Function compares
-- the stored secret and each user's local time before sending anything.
select cron.schedule(
  'gemo-daily-routine-reminders',
  '*/5 * * * *',
  $job$
    select net.http_post(
      url := 'https://ejbkvpvcfktffcrzhhjh.supabase.co/functions/v1/send-routine-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-gemo-cron-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'gemo_cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 20000
    ) as request_id;
  $job$
);
