-- Elite Butchery: live prices, stock and shop settings.
-- Run once in a Supabase project (SQL Editor, or `supabase db query --linked --file`),
-- then run seed.sql. Safe to run again: it never touches existing prices.
--
-- Who can do what
--   anyone               read products and settings (they are on the website anyway)
--   people in shop_admins   change them
--   anyone else who signs up   nothing more than a visitor

create table if not exists public.shop_products (
  id          text primary key check (id ~ '^[a-z0-9-]{1,80}$'),
  name        text not null check (name <> ''),
  swahili     text not null default '',
  category    text not null default 'Other',
  description text not null default '',
  art         text not null default 'beef',
  img         text not null default '',
  unit        text not null default 'kg' check (unit in ('kg', 'each')),
  price       numeric(10, 2) not null check (price > 0),
  price_from  boolean not null default false,
  price_note  text not null default '',
  step        numeric(6, 2) not null default 0.5 check (step > 0),
  min         numeric(6, 2) not null default 0.5 check (min > 0),
  start_qty   numeric(6, 2),
  available   boolean not null default true,
  tag         text not null default '',
  prep        jsonb not null default '[]' check (jsonb_typeof(prep) = 'array'),
  sort        integer not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.shop_settings (
  id          integer primary key default 1 check (id = 1),
  data        jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at  timestamptz not null default now()
);

create table if not exists public.shop_admins (
  user_id     uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.shop_touch_updated_at() returns trigger
  language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
revoke all on function public.shop_touch_updated_at() from public, anon, authenticated;

drop trigger if exists touch on public.shop_products;
create trigger touch before update on public.shop_products for each row execute function public.shop_touch_updated_at();
drop trigger if exists touch on public.shop_settings;
create trigger touch before update on public.shop_settings for each row execute function public.shop_touch_updated_at();

-- what each role may attempt
revoke all on public.shop_products, public.shop_settings, public.shop_admins from anon, authenticated;
grant select on public.shop_products, public.shop_settings to anon, authenticated;
grant insert, update, delete on public.shop_products to authenticated;
grant update (data) on public.shop_settings to authenticated;
grant select on public.shop_admins to authenticated;

-- which rows it then applies to
alter table public.shop_products      enable row level security;
alter table public.shop_settings enable row level security;
alter table public.shop_admins   enable row level security;

drop policy if exists "see own admin row" on public.shop_admins;
create policy "see own admin row" on public.shop_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "anyone reads products" on public.shop_products;
create policy "anyone reads products" on public.shop_products for select to anon, authenticated using (true);
drop policy if exists "anyone reads settings" on public.shop_settings;
create policy "anyone reads settings" on public.shop_settings for select to anon, authenticated using (true);

drop policy if exists "admins add products" on public.shop_products;
create policy "admins add products" on public.shop_products for insert to authenticated
  with check (exists (select 1 from public.shop_admins where user_id = (select auth.uid())));
drop policy if exists "admins change products" on public.shop_products;
create policy "admins change products" on public.shop_products for update to authenticated
  using (exists (select 1 from public.shop_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.shop_admins where user_id = (select auth.uid())));
drop policy if exists "admins remove products" on public.shop_products;
create policy "admins remove products" on public.shop_products for delete to authenticated
  using (exists (select 1 from public.shop_admins where user_id = (select auth.uid())));
drop policy if exists "admins change settings" on public.shop_settings;
create policy "admins change settings" on public.shop_settings for update to authenticated
  using (exists (select 1 from public.shop_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.shop_admins where user_id = (select auth.uid())));

-- After creating the owner's login (Authentication > Users > Add user), make it an admin:
--   insert into public.shop_admins select id from auth.users where email = 'owner@example.com';
