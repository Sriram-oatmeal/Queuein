-- QueueIn database schema
-- Run this once in your Supabase project's SQL Editor (Supabase Dashboard > SQL Editor > New query).

create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists queue_types (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  type text not null check (type in ('trial_room', 'billing')),
  label text not null,
  num_stations int not null default 1,
  active_stations int not null default 1,
  avg_service_minutes numeric not null default 5,
  created_at timestamptz not null default now(),
  unique (store_id, type)
);

create table if not exists queue_entries (
  id uuid primary key default gen_random_uuid(),
  queue_type_id uuid not null references queue_types(id) on delete cascade,
  customer_name text not null,
  client_token uuid not null,
  status text not null default 'waiting'
    check (status in ('waiting', 'called', 'serving', 'done', 'no_show', 'left')),
  joined_at timestamptz not null default now(),
  called_at timestamptz,
  served_at timestamptz
);

create index if not exists idx_queue_entries_queue_type on queue_entries (queue_type_id, status, joined_at);
create index if not exists idx_queue_types_store on queue_types (store_id);

-- Row level security -----------------------------------------------------

alter table stores enable row level security;
alter table queue_types enable row level security;
alter table queue_entries enable row level security;

-- Stores: anyone can read (the join page needs the store name), only the
-- owner can create/edit/delete their own stores.
create policy "Public can view stores" on stores
  for select using (true);

create policy "Owners can create stores" on stores
  for insert with check (auth.uid() = owner_id);

create policy "Owners can update stores" on stores
  for update using (auth.uid() = owner_id);

create policy "Owners can delete stores" on stores
  for delete using (auth.uid() = owner_id);

-- Queue types: anyone can read (needed for the join page and live status),
-- only the owning store's owner can create/edit/delete.
create policy "Public can view queue types" on queue_types
  for select using (true);

create policy "Owners manage queue types insert" on queue_types
  for insert with check (
    exists (select 1 from stores where stores.id = queue_types.store_id and stores.owner_id = auth.uid())
  );

create policy "Owners manage queue types update" on queue_types
  for update using (
    exists (select 1 from stores where stores.id = queue_types.store_id and stores.owner_id = auth.uid())
  );

create policy "Owners manage queue types delete" on queue_types
  for delete using (
    exists (select 1 from stores where stores.id = queue_types.store_id and stores.owner_id = auth.uid())
  );

-- Queue entries: anyone can read (needed to compute live position) and
-- anyone can insert a new waiting entry (this is how customers join with no
-- login). Updates are split so store owners can change anything, while an
-- anonymous customer can only flip their own waiting entry to "left"
-- (cancel). NOTE: because customers aren't authenticated, this MVP doesn't
-- cryptographically verify a customer owns the specific row they're
-- cancelling — anyone with the join link could in principle cancel someone
-- else's "waiting" entry. That's a low-stakes inconvenience, not a data
-- leak, and is a reasonable simplification for a first version; it can be
-- hardened later with a token-checked Postgres function if needed.
create policy "Public can view queue entries" on queue_entries
  for select using (true);

create policy "Public can join queue" on queue_entries
  for insert with check (status = 'waiting');

create policy "Update queue entries" on queue_entries
  for update
  using (
    exists (
      select 1 from queue_types jt
      join stores s on s.id = jt.store_id
      where jt.id = queue_entries.queue_type_id and s.owner_id = auth.uid()
    )
    or status = 'waiting'
  )
  with check (
    exists (
      select 1 from queue_types jt
      join stores s on s.id = jt.store_id
      where jt.id = queue_entries.queue_type_id and s.owner_id = auth.uid()
    )
    or status = 'left'
  );

-- Realtime: let the frontend subscribe to live changes on these tables.
alter publication supabase_realtime add table queue_entries;
alter publication supabase_realtime add table queue_types;
