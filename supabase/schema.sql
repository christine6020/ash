create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 3 and 24),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_display_name_lower_key
  on public.profiles (lower(display_name));

create table if not exists public.novels (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  url text not null check (url ~* '^https?://'),
  normalized_url text generated always as (
    lower(regexp_replace(
      regexp_replace(split_part(split_part(url, '?', 1), '#', 1), '^https?://(www\.)?', '', 'i'),
      '/+$', ''
    ))
  ) stored,
  author text not null check (char_length(trim(author)) between 1 and 160),
  normalized_title text generated always as (regexp_replace(lower(title), '[^a-z0-9]', '', 'g')) stored,
  normalized_author text generated always as (regexp_replace(lower(author), '[^a-z0-9]', '', 'g')) stored,
  genre text not null check (genre in ('Fantasy', 'Romance', 'Sci-Fi', 'Mystery', 'Horror', 'Drama', 'Action', 'Slice of Life')),
  platform text not null check (platform in ('Wattpad', 'Royal Road', 'Webnovel', 'Scribble Hub', 'AO3', 'Other')),
  status text not null check (status in ('Ongoing', 'Completed', 'Hiatus')),
  cover text,
  submitted_by uuid references public.profiles (id) on delete set null,
  state text not null default 'pending' check (state in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create unique index if not exists novels_normalized_url_key
  on public.novels (normalized_url);

create unique index if not exists novels_title_author_key
  on public.novels (normalized_title, normalized_author);

create table if not exists public.reading_lists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  novel_id uuid not null references public.novels (id) on delete cascade,
  status text not null check (status in ('Want to Read', 'Currently Reading', 'Completed', 'On Hold', 'Dropped')),
  created_at timestamptz not null default now(),
  primary key (user_id, novel_id)
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create unique index if not exists collections_user_name_lower_key
  on public.collections (user_id, lower(name));

create table if not exists public.collection_novels (
  collection_id uuid not null references public.collections (id) on delete cascade,
  novel_id uuid not null references public.novels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (collection_id, novel_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('Broken link', 'Inappropriate')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_display_name text;
begin
  new_display_name := left(
    regexp_replace(
      coalesce(
        nullif(new.raw_user_meta_data ->> 'display_name', ''),
        split_part(coalesce(new.email, 'reader'), '@', 1)
      ),
      '[^A-Za-z0-9_]', '', 'g'
    ),
    24
  );
  if char_length(new_display_name) < 3 then
    new_display_name := 'Reader_' || left(new.id::text, 7);
  end if;
  if exists (select 1 from public.profiles where lower(display_name) = lower(new_display_name)) then
    new_display_name := left(new_display_name, 16) || '_' || left(new.id::text, 7);
  end if;
  insert into public.profiles (id, display_name)
  values (new.id, new_display_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.novels enable row level security;
alter table public.reading_lists enable row level security;
alter table public.collections enable row level security;
alter table public.collection_novels enable row level security;
alter table public.reports enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.novels to anon, authenticated;
grant insert, update, delete on public.novels to authenticated;
grant select, insert, update, delete on public.reading_lists to authenticated;
grant select, insert, update, delete on public.collections to authenticated;
grant select, insert, delete on public.collection_novels to authenticated;
grant select, insert, delete on public.reports to authenticated;

drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles
  for select using (true);

drop policy if exists "Users update their display name" on public.profiles;
create policy "Users update their display name" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "Approved novels and own submissions are visible" on public.novels;
create policy "Approved novels and own submissions are visible" on public.novels
  for select using (state = 'approved' or submitted_by = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Authenticated users submit novels" on public.novels;
create policy "Authenticated users submit novels" on public.novels
  for insert to authenticated
  with check (
    submitted_by = (select auth.uid())
    and (state = 'pending' or (select public.is_admin()))
  );

drop policy if exists "Admins update novels" on public.novels;
create policy "Admins update novels" on public.novels
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete novels" on public.novels;
create policy "Admins delete novels" on public.novels
  for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "Users manage their reading lists" on public.reading_lists;
create policy "Users manage their reading lists" on public.reading_lists
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users manage their collections" on public.collections;
create policy "Users manage their collections" on public.collections
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users manage novels in their collections" on public.collection_novels;
create policy "Users manage novels in their collections" on public.collection_novels
  for all to authenticated
  using (
    exists (
      select 1 from public.collections
      where id = collection_id and user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.collections
      where id = collection_id and user_id = (select auth.uid())
    )
  );

drop policy if exists "Authenticated users submit reports" on public.reports;
create policy "Authenticated users submit reports" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "Admins view reports" on public.reports;
create policy "Admins view reports" on public.reports
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins delete reports" on public.reports;
create policy "Admins delete reports" on public.reports
  for delete to authenticated
  using ((select public.is_admin()));

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

notify pgrst, 'reload schema';
