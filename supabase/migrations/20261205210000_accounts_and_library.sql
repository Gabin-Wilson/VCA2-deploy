-- Teacher accounts and public course library (ADR 0008, ADR 0009).
--   1. teacher accounts and their sessions,
--   2. course ownership, visibility and library metadata,
--   3. listing of the library,
--   4. duplication of a public course.
-- Earlier migrations are already applied and are left untouched.

-- 1. Accounts and sessions ---------------------------------------------------

-- Teacher accounts. Passwords are stored as scrypt hashes, computed by the
-- server (src/lib/security/passwords.ts). Students keep playing without an
-- account (ADR 0002).
create table accounts (
  id uuid primary key default gen_random_uuid(),
  -- Stored lowercased by the server; the unique index below enforces it.
  email text not null check (char_length(email) between 3 and 254),
  display_name text not null check (char_length(display_name) between 1 and 60),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create unique index accounts_email_idx on accounts (lower(email));

-- One row per signed-in browser. Only the hash of the session token is kept,
-- like admin and player tokens: a database dump does not hand out sessions.
create table sessions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index sessions_account_id_idx on sessions (account_id);

-- 2. Courses: owner, visibility, library metadata ---------------------------

-- Courses created before this migration have no owner and stay managed by
-- their admin link until a teacher attaches them to an account.
alter table courses
  add column owner_id uuid references accounts (id) on delete cascade,
  add column visibility text not null default 'private'
    check (visibility in ('private', 'public')),
  -- Subject and level keys are validated by the server against
  -- src/lib/config/library.ts; the database only bounds their length so the
  -- lists can change without a migration.
  add column subject text check (subject is null or char_length(subject) between 1 and 40),
  add column level text check (level is null or char_length(level) between 1 and 40),
  add column description text not null default '' check (char_length(description) <= 500),
  add column allow_remix boolean not null default true,
  add column forked_from uuid references courses (id) on delete set null;

-- A public course shows its author and is filtered by subject and level.
alter table courses add constraint courses_public_needs_listing check (
  visibility = 'private'
  or (owner_id is not null and subject is not null and level is not null)
);

create index courses_owner_id_idx on courses (owner_id);
create index courses_forked_from_idx on courses (forked_from);
create index courses_library_idx on courses (created_at desc)
  where visibility = 'public' and status = 'published';

alter table accounts enable row level security;
alter table sessions enable row level security;
revoke all on accounts, sessions from anon, authenticated;
grant all on accounts, sessions to service_role;

-- 3. Library listing --------------------------------------------------------

-- Lists the published public courses with their counters. Never returns the
-- admin token hash nor the author's e-mail. `p_search` is matched with
-- ILIKE: the caller escapes `%`, `_` and `\`. `p_sort` is 'popular' (players
-- first) or 'recent'. Called with the secret key only.
create function list_public_courses(
  p_search text,
  p_subject text,
  p_level text,
  p_sort text,
  p_limit integer,
  p_offset integer
)
returns table (
  id uuid,
  title text,
  share_code text,
  subject text,
  level text,
  description text,
  author_name text,
  allow_remix boolean,
  question_count bigint,
  player_count bigint,
  remix_count bigint,
  created_at timestamptz
)
language sql
stable
set search_path = public
as $$
  select
    c.id,
    c.title,
    c.share_code,
    c.subject,
    c.level,
    c.description,
    a.display_name,
    c.allow_remix,
    (select count(*) from questions q where q.course_id = c.id),
    (select count(*) from players p where p.course_id = c.id),
    (select count(*) from courses f where f.forked_from = c.id),
    c.created_at
  from courses c
  join accounts a on a.id = c.owner_id
  where c.visibility = 'public'
    and c.status = 'published'
    and (p_search is null or c.title ilike '%' || p_search || '%')
    and (p_subject is null or c.subject = p_subject)
    and (p_level is null or c.level = p_level)
  order by
    case when p_sort = 'popular'
      then (select count(*) from players p where p.course_id = c.id)
    end desc nulls last,
    c.created_at desc,
    c.id
  limit p_limit
  offset p_offset;
$$;

revoke execute on function list_public_courses(text, text, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function list_public_courses(text, text, text, text, integer, integer)
  to service_role;

-- 4. Duplication ------------------------------------------------------------

-- Copies a published public course that allows it into a new private draft
-- owned by `p_owner_id`, questions included, in one transaction. Documents,
-- players and scores are not copied, and the copy starts with no AI
-- generation used. Errors the caller maps:
--   * 'not_remixable' (P0001): the source is missing, private, a draft, or
--     its author disabled duplication;
--   * unique violation (23505): the share code is taken, retry with another.
-- Called with the secret key only.
create function fork_course(
  p_source_id uuid,
  p_owner_id uuid,
  p_share_code text,
  p_admin_token_hash text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_source courses%rowtype;
  v_new_id uuid;
begin
  select * into v_source
  from courses
  where id = p_source_id
    and visibility = 'public'
    and status = 'published'
    and allow_remix;

  if not found then
    raise exception using errcode = 'P0001', message = 'not_remixable';
  end if;

  insert into courses (
    title, share_code, admin_token_hash, owner_id, subject, level, description, forked_from
  )
  values (
    left(v_source.title, 192) || ' (copie)',
    p_share_code,
    p_admin_token_hash,
    p_owner_id,
    v_source.subject,
    v_source.level,
    v_source.description,
    v_source.id
  )
  returning id into v_new_id;

  insert into questions (course_id, prompt, choices, correct_index, explanation, difficulty)
  select v_new_id, prompt, choices, correct_index, explanation, difficulty
  from questions
  where course_id = v_source.id;

  return v_new_id;
end;
$$;

revoke execute on function fork_course(uuid, uuid, text, text)
  from public, anon, authenticated;
grant execute on function fork_course(uuid, uuid, text, text)
  to service_role;
