-- Aridj Collection — Supabase schema (prototype migration path)
-- The current build persists state in localStorage (see src/store.tsx).
-- Run this in Supabase SQL Editor, then point the store layer at this table
-- (single-row JSONB state mirrors the local model 1:1).

create table if not exists public.store_state (
  id text primary key default 'main',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.store_state (id, data)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- Demo policies: permissive for anon/authenticated.
-- ⚠️ For production, restrict writes to authenticated admins only.
alter table public.store_state enable row level security;

drop policy if exists "anon read"  on public.store_state;
drop policy if exists "anon write" on public.store_state;
create policy "anon read"  on public.store_state for select to anon, authenticated using (true);
create policy "anon write" on public.store_state for insert to anon, authenticated with check (true);
create policy "anon write upd" on public.store_state for update to anon, authenticated using (true) with check (true);
