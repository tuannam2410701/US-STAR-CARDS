-- US-STAR-CARDS: public read-only share links.
create table if not exists public.shared_collections (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
alter table public.shared_collections enable row level security;
drop policy if exists "Read active shared collections" on public.shared_collections;
create policy "Read active shared collections"
on public.shared_collections for select to anon, authenticated
using (revoked_at is null);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shared-media', 'shared-media', true, 25000000, array['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/wav','audio/mp4','audio/ogg'])
on conflict (id) do update set public = true, file_size_limit = 25000000;
-- Writes are performed only by the Edge Function using its server-side service role key.

-- Minimal per-IP throttle for the public create-share endpoint.
create table if not exists public.share_creation_events (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists share_creation_events_ip_created_idx
on public.share_creation_events (ip_hash, created_at desc);
alter table public.share_creation_events enable row level security;
