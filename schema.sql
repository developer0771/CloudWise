create table if not exists public.scenarios (
 id uuid primary key, workload jsonb not null, created_at timestamptz default now()
);
alter table public.scenarios enable row level security;
revoke all on public.scenarios from anon, authenticated;
grant select,insert on public.scenarios to service_role;
