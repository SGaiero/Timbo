create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_device_push_tokens_profile
  on public.device_push_tokens (profile_id);

alter table public.device_push_tokens enable row level security;

drop policy if exists device_push_tokens_own on public.device_push_tokens;
create policy device_push_tokens_own
  on public.device_push_tokens
  for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
