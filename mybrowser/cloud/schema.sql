-- MyKiwi Cloud Tools: table for permanent website edits.
-- Run this in the SQL editor of your Lovable Cloud / Supabase backend.
create table if not exists public.page_edits (
  id uuid primary key default gen_random_uuid(),
  page_key text not null,            -- origin + path, e.g. https://example.com/pricing
  site text not null,                -- host, e.g. example.com
  selector text not null,            -- CSS selector of the element
  kind text not null check (kind in ('replace','insert')),
  content text not null check (char_length(content) <= 5000),
  device_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_key, selector)
);

create index if not exists page_edits_page_key_idx on public.page_edits (page_key);

alter table public.page_edits enable row level security;

-- Personal-use policy: anyone holding your anon key can read/write.
-- Keep the key private, or replace these with auth-based policies before sharing the extension.
drop policy if exists "page_edits read" on public.page_edits;
drop policy if exists "page_edits write" on public.page_edits;
drop policy if exists "page_edits update" on public.page_edits;
drop policy if exists "page_edits delete" on public.page_edits;
create policy "page_edits read"   on public.page_edits for select using (true);
create policy "page_edits write"  on public.page_edits for insert with check (true);
create policy "page_edits update" on public.page_edits for update using (true) with check (true);
create policy "page_edits delete" on public.page_edits for delete using (true);

grant select, insert, update, delete on public.page_edits to anon, authenticated;

-- Optional: enable realtime broadcasts for this table
alter publication supabase_realtime add table public.page_edits;
