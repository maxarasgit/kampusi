-- Kampusi live backend: canteen orders and lecture check-ins.
-- Paste the whole file into the Supabase SQL Editor and run it. Running it again is safe.
--
-- Who can do what (row level security on every table):
--   students   anonymous sign-ins from the app. They place orders, see only their own, and mark
--              their own ready order as picked up. They add their own check-ins and cannot read any.
--   kitchen    staff with role 'kitchen'. They see today's orders and move them along.
--   lecturer   staff with role 'lecturer'. They see check-ins.
-- The anon key in js/config.js is public by design; these rules are what guard the data.

-- ---------- Staff ----------
create table if not exists public.staff (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('kitchen', 'lecturer')),
  primary key (user_id, role)
);
alter table public.staff enable row level security;

drop policy if exists "staff read own roles" on public.staff;
create policy "staff read own roles" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_staff(want text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = want);
$$;
revoke all on function public.is_staff(text) from public, anon;
grant execute on function public.is_staff(text) to authenticated;

-- ---------- Canteen orders ----------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  no integer generated always as identity (start with 101) unique,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  items jsonb not null,
  pickup text not null check (char_length(pickup) between 1 and 40),
  status text not null default 'accepted' check (status in ('accepted', 'cooking', 'ready', 'picked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_open on public.orders (created_at) where status <> 'picked';
create index if not exists orders_user on public.orders (user_id);
alter table public.orders enable row level security;

-- items: 1 to 20 lines of { "n": dish name, "q": quantity 1 to 20 }
create or replace function public.orders_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  line jsonb;
  forward constant text[] := array['accepted', 'cooking', 'ready', 'picked'];
begin
  if tg_op = 'INSERT' then
    if jsonb_typeof(new.items) <> 'array' or jsonb_array_length(new.items) not between 1 and 20 then
      raise exception 'order items must be a list of 1 to 20 dishes' using errcode = '22023';
    end if;
    for line in select * from jsonb_array_elements(new.items) loop
      if jsonb_typeof(line) <> 'object'
        or jsonb_typeof(line -> 'n') <> 'string' or char_length(line ->> 'n') not between 1 and 80
        or jsonb_typeof(line -> 'q') <> 'number' or (line ->> 'q') !~ '^[0-9]+$' or (line ->> 'q')::int not between 1 and 20
        or (select count(*) from jsonb_object_keys(line)) <> 2 then
        raise exception 'each dish needs a name and a quantity from 1 to 20' using errcode = '22023';
      end if;
    end loop;
    if (select count(*) from public.orders where user_id = new.user_id and status <> 'picked') >= 3 then
      raise exception 'at most 3 open orders per student' using errcode = '53400';
    end if;
    return new;
  end if;
  -- updates: the column grants below let only the status change; it moves forward only
  if array_position(forward, new.status) <= array_position(forward, old.status) then
    raise exception 'order status only moves forward' using errcode = '22023';
  end if;
  if not public.is_staff('kitchen') and not (old.status = 'ready' and new.status = 'picked') then
    raise exception 'a student can only pick up a ready order' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists orders_guard on public.orders;
create trigger orders_guard before insert or update on public.orders
  for each row execute function public.orders_guard();

drop policy if exists "students place orders" on public.orders;
create policy "students place orders" on public.orders
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "students and kitchen read orders" on public.orders;
create policy "students and kitchen read orders" on public.orders
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff('kitchen')));
drop policy if exists "students and kitchen move orders" on public.orders;
create policy "students and kitchen move orders" on public.orders
  for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff('kitchen')))
  with check (user_id = (select auth.uid()) or (select public.is_staff('kitchen')));

-- ---------- Lecture check-ins ----------
-- The app sends only the signed attendance token it scanned. The course, room and code window are read
-- from the token here, never from the client; lecturer.html shows a check-in only for a token it issued.
create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  token text not null unique check (char_length(token) between 20 and 600),
  course text not null default '',
  room text not null default '',
  win bigint not null default 0,
  day date not null default (now() at time zone 'Asia/Tbilisi')::date,
  created_at timestamptz not null default now(),
  unique (user_id, course, day)
);
create index if not exists checkins_course_day on public.checkins (course, day);
alter table public.checkins enable row level security;

create or replace function public.checkins_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  part text := split_part(new.token, '.', 1);
  body jsonb;
  now_win bigint := floor(extract(epoch from now()) / 10);
begin
  begin
    body := convert_from(decode(rpad(translate(part, '-_', '+/'), ((char_length(part) + 3) / 4) * 4, '='), 'base64'), 'UTF8')::jsonb;
  exception when others then
    raise exception 'not an attendance code' using errcode = '22023';
  end;
  if body ->> 'k' is distinct from 'a' or coalesce(body ->> 'c', '') !~ '^[A-Z]{2,4}[0-9]{3}$'
    or coalesce(body ->> 'r', '') !~ '^[0-9A-Za-z-]{1,8}$' or coalesce(body ->> 't', '') !~ '^[0-9]+$' then
    raise exception 'not an attendance code' using errcode = '22023';
  end if;
  new.course := body ->> 'c';
  new.room := body ->> 'r';
  new.win := (body ->> 't')::bigint;
  -- a code is valid for 30 seconds; a little slack covers clock drift and a slow network
  if abs(now_win - new.win) > 9 then
    raise exception 'attendance code expired' using errcode = '22023';
  end if;
  return new;
end;
$$;
drop trigger if exists checkins_guard on public.checkins;
create trigger checkins_guard before insert on public.checkins
  for each row execute function public.checkins_guard();

drop policy if exists "students check in" on public.checkins;
create policy "students check in" on public.checkins
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "lecturers read check-ins" on public.checkins;
create policy "lecturers read check-ins" on public.checkins
  for select to authenticated using ((select public.is_staff('lecturer')));

-- ---------- Privileges: nothing for signed-out callers, only the columns each role may write.
-- Status, owner and times are left to their defaults on insert, so a client cannot set them. ----------
revoke all on public.staff, public.orders, public.checkins from anon, authenticated;
grant select on public.staff to authenticated;
grant select, insert (name, items, pickup) on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
grant select, insert (name, token) on public.checkins to authenticated;

-- ---------- Realtime: the kitchen and the phone hear order changes, the lecturer hears check-ins ----------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'checkins') then
    alter publication supabase_realtime add table public.checkins;
  end if;
end;
$$;
