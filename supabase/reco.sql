-- Kampusi, recommendation letters (Lane G).
-- Run this whole file once in the Supabase SQL Editor (Dashboard, SQL Editor, New query, paste, Run), in the project that
-- already has setup.sql. It touches nothing of setup.sql (every name here starts with reco_), so either order works.
-- Safe to run again: nothing is dropped, and existing teacher codes are kept.
--
-- The tables are closed to the public anon key. The site and teacher.html reach them only through the functions below:
--   student: reco_send, reco_status     (the request id, a random UUID, is the student's key to their own request; the app calls
--                                        them with its anonymous session, so they are granted to anon and authenticated)
--   teacher: reco_login, reco_inbox, reco_open, reco_decide, reco_deliver   (every call carries the teacher's access code)
--   public:  reco_letter                (the signed letter, for letter.html)
-- The result of the last statement lists one access code per teacher. It is shown only now: copy the codes and give each
-- teacher theirs. Only a hash is stored. To replace a lost code, run:  select public.reco_new_code('L1');

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.reco_teachers (
  id text primary key check (id ~ '^L[0-9]{1,2}$'),
  name text not null check (char_length(name) between 1 and 80),
  title text not null check (char_length(title) between 1 and 80),
  code_hash text not null unique
);

create table if not exists public.reco_requests (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.reco_teachers (id),
  course text not null check (course ~ '^[A-Z]{2,4}[0-9]{3}$'),
  course_name text not null check (char_length(course_name) between 1 and 120),
  purpose smallint not null check (purpose between 0 and 4),
  org text not null check (char_length(org) between 2 and 80),
  deadline date not null,
  reason text not null check (char_length(reason) between 20 and 1000),
  student_id text not null check (char_length(student_id) between 3 and 30),
  profile jsonb not null check (jsonb_typeof(profile) = 'object' and char_length(profile::text) <= 6000),
  status text not null default 'sent' check (status in ('sent', 'seen', 'accepted', 'declined', 'ready')),
  note text check (char_length(note) <= 300),
  letter text check (char_length(letter) between 100 and 4000),
  letter_token text check (char_length(letter_token) <= 2000),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  decided_at timestamptz,
  ready_at timestamptz
);
create index if not exists reco_requests_teacher on public.reco_requests (teacher_id, created_at desc);
create index if not exists reco_requests_student on public.reco_requests (student_id, created_at);

alter table public.reco_teachers enable row level security;
alter table public.reco_requests enable row level security;
revoke all on public.reco_teachers, public.reco_requests from anon, authenticated;

-- Internal helper, not callable from the site: the teacher an access code belongs to.
create or replace function public.reco_teacher_of(p_code text) returns public.reco_teachers
language plpgsql stable security definer set search_path = '' as $$
declare t public.reco_teachers;
begin
  select * into t from public.reco_teachers
  where code_hash = encode(extensions.digest(upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')), 'sha256'), 'hex');
  if not found then raise exception 'bad_code'; end if;
  return t;
end $$;

-- Internal helper, not callable from the site: the name of a letter's text in a signed token (first 128 bits of SHA-256, base64url).
create or replace function public.reco_text_hash(p_text text) returns text
language sql immutable set search_path = '' as $$
  select translate(rtrim(encode(substring(extensions.digest(convert_to(p_text, 'UTF8'), 'sha256') from 1 for 16), 'base64'), '='), '+/', '-_')
$$;

create or replace function public.reco_send(
  p_teacher text, p_course text, p_course_name text, p_purpose int, p_org text, p_deadline date, p_reason text, p_student_id text, p_profile jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.reco_teachers where id = p_teacher) then raise exception 'bad_teacher'; end if;
  if p_deadline is null or p_deadline < current_date or p_deadline > current_date + 366 then raise exception 'bad_deadline'; end if;
  if (select count(*) from public.reco_requests where student_id = p_student_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'too_many';
  end if;
  insert into public.reco_requests (teacher_id, course, course_name, purpose, org, deadline, reason, student_id, profile)
  values (p_teacher, p_course, p_course_name, p_purpose, p_org, p_deadline, p_reason, p_student_id, p_profile)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.reco_status(p_ids uuid[])
returns table (id uuid, status text, note text, seen_at timestamptz, decided_at timestamptz, ready_at timestamptz, letter text, letter_token text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.status, r.note, r.seen_at, r.decided_at, r.ready_at, r.letter, r.letter_token
  from public.reco_requests r where r.id = any (p_ids[1:20])
$$;

create or replace function public.reco_login(p_code text) returns table (id text, name text, title text)
language plpgsql stable security definer set search_path = '' as $$
declare t public.reco_teachers;
begin
  t := public.reco_teacher_of(p_code);
  return query select t.id, t.name, t.title;
end $$;

create or replace function public.reco_inbox(p_code text)
returns table (
  id uuid, status text, course text, course_name text, purpose smallint, org text, deadline date, reason text, profile jsonb,
  note text, letter text, created_at timestamptz, seen_at timestamptz, decided_at timestamptz, ready_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare t public.reco_teachers;
begin
  t := public.reco_teacher_of(p_code);
  return query
    select r.id, r.status, r.course, r.course_name, r.purpose, r.org, r.deadline, r.reason, r.profile,
           r.note, r.letter, r.created_at, r.seen_at, r.decided_at, r.ready_at
    from public.reco_requests r where r.teacher_id = t.id order by r.created_at desc limit 100;
end $$;

-- The teacher opened a new request: the student sees "seen".
create or replace function public.reco_open(p_code text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.reco_teachers;
begin
  t := public.reco_teacher_of(p_code);
  update public.reco_requests set status = 'seen', seen_at = now() where id = p_id and teacher_id = t.id and status = 'sent';
end $$;

create or replace function public.reco_decide(p_code text, p_id uuid, p_accept boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.reco_teachers; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  t := public.reco_teacher_of(p_code);
  if not p_accept and v_note is null then raise exception 'note_needed'; end if;
  update public.reco_requests
    set status = case when p_accept then 'accepted' else 'declined' end, note = v_note, decided_at = now(), seen_at = coalesce(seen_at, now())
    where id = p_id and teacher_id = t.id and status in ('sent', 'seen');
  if not found then raise exception 'not_open'; end if;
end $$;

-- The signed letter: the token must be made of URL-safe characters only, be a letter token for this request and carry the hash of exactly this text.
create or replace function public.reco_deliver(p_code text, p_id uuid, p_text text, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.reco_teachers; v_body text; v_claims jsonb;
begin
  t := public.reco_teacher_of(p_code);
  if p_token !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then raise exception 'bad_token'; end if;
  begin
    v_body := translate(split_part(p_token, '.', 1), '-_', '+/');
    v_claims := convert_from(decode(rpad(v_body, ((length(v_body) + 3) / 4) * 4, '='), 'base64'), 'UTF8')::jsonb;
  exception when others then
    raise exception 'bad_token';
  end;
  if v_claims ->> 'k' is distinct from 'l' or v_claims ->> 'i' is distinct from p_id::text or v_claims ->> 'h' is distinct from public.reco_text_hash(p_text) then
    raise exception 'bad_token';
  end if;
  update public.reco_requests set status = 'ready', letter = p_text, letter_token = p_token, ready_at = now()
    where id = p_id and teacher_id = t.id and status = 'accepted';
  if not found then raise exception 'not_open'; end if;
end $$;

-- Public: the text of a signed letter, so letter.html can show it next to the signature check.
create or replace function public.reco_letter(p_id uuid) returns table (letter text, ready_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.letter, r.ready_at from public.reco_requests r where r.id = p_id and r.status = 'ready'
$$;

-- For the owner of the project, in the SQL Editor: a fresh access code for one teacher. Returns it once.
create or replace function public.reco_new_code(p_id text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_code text := upper(encode(extensions.gen_random_bytes(8), 'hex'));
begin
  update public.reco_teachers set code_hash = encode(extensions.digest(v_code, 'sha256'), 'hex') where id = p_id;
  if not found then raise exception 'bad_teacher'; end if;
  return regexp_replace(v_code, '(.{4})(?=.)', '\1-', 'g');
end $$;

revoke all on function
  public.reco_teacher_of(text), public.reco_text_hash(text), public.reco_send(text, text, text, int, text, date, text, text, jsonb),
  public.reco_status(uuid[]), public.reco_login(text), public.reco_inbox(text), public.reco_open(text, uuid),
  public.reco_decide(text, uuid, boolean, text), public.reco_deliver(text, uuid, text, text), public.reco_letter(uuid), public.reco_new_code(text)
from public, anon, authenticated;
grant execute on function
  public.reco_send(text, text, text, int, text, date, text, text, jsonb), public.reco_status(uuid[]), public.reco_login(text),
  public.reco_inbox(text), public.reco_open(text, uuid), public.reco_decide(text, uuid, boolean, text),
  public.reco_deliver(text, uuid, text, text), public.reco_letter(uuid)
to anon, authenticated;

-- The lecturers of the app. A teacher already in the table keeps their code and is not listed below.
with lecturers (id, name, title) as (values
  ('L1', 'ლევან კაპანაძე', 'ასოცირებული პროფესორი'),
  ('L2', 'თამარ გელაშვილი', 'ასისტენტ-პროფესორი'),
  ('L3', 'დავით ჩხეიძე', 'პროფესორი'),
  ('L4', 'ანა ლორთქიფანიძე', 'მოწვეული ლექტორი'),
  ('L5', 'ნიკა მესხი', 'ასოცირებული პროფესორი')
), codes as materialized (
  select id, name, title, upper(encode(extensions.gen_random_bytes(8), 'hex')) as code from lecturers
), added as (
  insert into public.reco_teachers (id, name, title, code_hash)
  select id, name, title, encode(extensions.digest(code, 'sha256'), 'hex') from codes
  on conflict (id) do nothing
  returning id
)
select c.id as teacher, c.name, regexp_replace(c.code, '(.{4})(?=.)', '\1-', 'g') as access_code
from codes c join added using (id) order by c.id;
