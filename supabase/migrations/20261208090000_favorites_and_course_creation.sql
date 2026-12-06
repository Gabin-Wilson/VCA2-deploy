-- Favorites and course-creation access.
--
-- 1. Favorites belong to an account and point at a course.
-- 2. `accounts.can_create_courses` replaces the sign-up lock: every account
--    can play and keep favorites; creating courses is unlocked per account.
-- 3. `list_public_courses` marks the favorites of an account and can keep
--    only those.

-- 1. Favorites --------------------------------------------------------------

create table course_favorites (
  account_id uuid not null references accounts (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (account_id, course_id)
);

create index course_favorites_course_id_idx on course_favorites (course_id);

alter table course_favorites enable row level security;
revoke all on course_favorites from anon, authenticated;
grant all on course_favorites to service_role;

-- 2. Course creation access -------------------------------------------------

alter table accounts add column can_create_courses boolean not null default false;
-- Accounts created before this migration were all allowed to create courses.
update accounts set can_create_courses = true;

-- 3. Library listing --------------------------------------------------------

drop function list_public_courses(text, text, text, text, integer, integer);

-- Same as before, plus `is_favorite` (for `p_account_id`, false for a
-- visitor) and the `p_favorites_only` filter. Called with the secret key only.
create function list_public_courses(
  p_search text,
  p_subject text,
  p_level text,
  p_sort text,
  p_limit integer,
  p_offset integer,
  p_account_id uuid default null,
  p_favorites_only boolean default false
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
  created_at timestamptz,
  is_favorite boolean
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
    (select count(*) from courses d where d.forked_from = c.id),
    c.created_at,
    exists (
      select 1 from course_favorites f
      where f.course_id = c.id and f.account_id = p_account_id
    )
  from courses c
  join accounts a on a.id = c.owner_id
  where c.visibility = 'public'
    and c.status = 'published'
    and (p_search is null or c.title ilike '%' || p_search || '%')
    and (p_subject is null or c.subject = p_subject)
    and (p_level is null or c.level = p_level)
    and (
      not p_favorites_only
      or exists (
        select 1 from course_favorites f
        where f.course_id = c.id and f.account_id = p_account_id
      )
    )
  order by
    case when p_sort = 'popular'
      then (select count(*) from players p where p.course_id = c.id)
    end desc nulls last,
    c.created_at desc,
    c.id
  limit p_limit
  offset p_offset;
$$;

revoke execute on function list_public_courses(text, text, text, text, integer, integer, uuid, boolean)
  from public, anon, authenticated;
grant execute on function list_public_courses(text, text, text, text, integer, integer, uuid, boolean)
  to service_role;
