create table public.validation_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_title text not null default 'Mon projet'
    check (char_length(project_title) between 1 and 120),
  idea text not null
    check (char_length(idea) between 10 and 500),
  context jsonb not null default '{}'::jsonb,
  report jsonb not null,
  score integer not null check (score between 0 and 100),
  verdict text not null check (verdict in ('GO', 'ITERATE', 'PAUSE')),
  created_at timestamptz not null default now()
);

create index validation_reports_user_created_idx
  on public.validation_reports (user_id, created_at desc);

alter table public.validation_reports enable row level security;

create policy "Users can read their own validation reports"
  on public.validation_reports
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own validation reports"
  on public.validation_reports
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own validation reports"
  on public.validation_reports
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.validation_reports from anon;
grant select, insert, delete on table public.validation_reports to authenticated;
