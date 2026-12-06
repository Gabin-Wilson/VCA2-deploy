-- Course cover image chosen by its owner (library cards, Mes cours).
--
-- courses.cover_path is the object path of the image in the public bucket
-- course-covers (`<course id>/<uuid>.<ext>`); null means no custom image, and
-- the cards then show the illustration of the course subject. The images are
-- public on purpose: library cards are public. The server uploads through
-- signed URLs and checks size and type; the bucket limits them too.
-- list_public_courses returns the path, so it is recreated (same body as
-- 20261208090000, one more column). A duplicated course starts without image.

alter table courses add column cover_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-covers',
  'course-covers',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop function list_public_courses(text, text, text, text, integer, integer, uuid, boolean);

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
  is_favorite boolean,
  cover_path text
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
    ),
    c.cover_path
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
