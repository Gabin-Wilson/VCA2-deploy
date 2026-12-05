-- Hardening after review of the first schema:
--   1. per-course cap on AI generations (OpenAI budget),
--   2. runs remember their question list, so record_answer can refuse a
--      question outside the run and a survival run past its last life,
--   3. scores are readable only for published courses,
--   4. storage bucket limited in size and type.
-- The first migration is already applied and is left untouched.

-- 1. Generation cap ---------------------------------------------------------

alter table courses add column generation_count integer not null default 0;

-- Claims one generation slot atomically: the row is locked by the update, so
-- two concurrent requests cannot both take the last slot. Returns false when
-- the cap is reached or the course does not exist. Called with the secret
-- key only. The cap itself (`MAX_GENERATIONS_PER_COURSE`) lives in
-- src/lib/config/generation.ts and is passed in.
create function claim_generation_slot(p_course_id uuid, p_max integer)
returns boolean
language plpgsql
set search_path = public
as $$
begin
  update courses
  set generation_count = generation_count + 1
  where id = p_course_id
    and generation_count < p_max;
  return found;
end;
$$;

revoke execute on function claim_generation_slot(uuid, integer)
  from public, anon, authenticated;
grant execute on function claim_generation_slot(uuid, integer)
  to service_role;

-- 2. Runs keep their questions; record_answer enforces them ----------------

-- Runs started before this migration have an empty list: their answers are
-- refused, the player simply starts a new run.
alter table runs add column question_ids uuid[] not null default '{}';

drop function record_answer(uuid, uuid, smallint, boolean, integer, integer);

-- Records one answer atomically: a crash between the writes would otherwise
-- leave the run total and the leaderboard out of sync. The run row is locked
-- first, so concurrent answers of one run are serialised and the wrong-answer
-- count below cannot be raced. Errors the caller maps to HTTP statuses:
--   * 'question_not_in_run' (P0001): the question is not in the run's list;
--   * 'run_over' (P0001): `p_max_wrong` is set (survival) and already reached;
--   * unique violation (23505): the question was already answered in the run.
-- Called with the secret key only.
create function record_answer(
  p_run_id uuid,
  p_question_id uuid,
  p_choice_index smallint,
  p_is_correct boolean,
  p_elapsed_ms integer,
  p_points integer,
  p_max_wrong integer
) returns integer
language plpgsql
set search_path = public
as $$
declare
  v_player_id uuid;
  v_course_id uuid;
  v_game_id text;
  v_question_ids uuid[];
  v_nickname text;
  v_run_points integer;
begin
  select player_id, course_id, game_id, question_ids
  into v_player_id, v_course_id, v_game_id, v_question_ids
  from runs
  where id = p_run_id
  for update;

  if not found or not (p_question_id = any (v_question_ids)) then
    raise exception using errcode = 'P0001', message = 'question_not_in_run';
  end if;

  if p_max_wrong is not null
    and (select count(*) from answers where run_id = p_run_id and not is_correct) >= p_max_wrong
  then
    raise exception using errcode = 'P0001', message = 'run_over';
  end if;

  insert into answers (run_id, question_id, choice_index, is_correct, elapsed_ms, points)
  values (p_run_id, p_question_id, p_choice_index, p_is_correct, p_elapsed_ms, p_points);

  update runs
  set points = points + p_points
  where id = p_run_id
  returning points into v_run_points;

  select nickname into v_nickname from players where id = v_player_id;

  insert into scores (course_id, player_id, nickname, game_id, best_points, updated_at)
  values (v_course_id, v_player_id, v_nickname, v_game_id, v_run_points, now())
  on conflict (player_id, game_id) do update
  set best_points = greatest(scores.best_points, excluded.best_points),
      nickname = excluded.nickname,
      updated_at = now();

  return v_run_points;
end;
$$;

revoke execute on function record_answer(uuid, uuid, smallint, boolean, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function record_answer(uuid, uuid, smallint, boolean, integer, integer, integer)
  to service_role;

-- 3. Scores readable for published courses only ---------------------------

-- The browser (anon) cannot read `courses`, so the policy asks a security
-- definer function. It only answers yes or no for a course id.
create function public.is_course_published(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from courses where id = p_course_id and status = 'published'
  );
$$;

revoke execute on function public.is_course_published(uuid) from public;
grant execute on function public.is_course_published(uuid) to anon, authenticated;

drop policy "scores are publicly readable" on scores;

create policy "scores of published courses are publicly readable"
  on scores for select
  to anon, authenticated
  using (public.is_course_published(course_id));

-- 4. Storage bucket limits ---------------------------------------------------

-- Must match MAX_DOCUMENT_SIZE_BYTES and ACCEPTED_DOCUMENT_TYPES in
-- src/lib/config/generation.ts: change both together.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array[
      'application/pdf',
      'text/plain',
      'text/markdown',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif'
    ]
where id = 'documents';
