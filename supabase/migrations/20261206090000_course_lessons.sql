-- Course lessons generated with the questions (ADR 0010).
--   1. lessons ("notions"): one revision sheet per notion of the course,
--   2. questions point to their lesson and explain each choice,
--   3. course overview (synthesis of the whole course),
--   4. duplication copies lessons and the overview,
--   5. review runs ("Réviser mes erreurs") stay off the leaderboard,
--   6. list of the questions a player last answered wrong.
-- Earlier migrations are already applied and are left untouched.

-- 1. Lessons -----------------------------------------------------------------

-- Lengths are validated by the server against src/lib/config/lessons.ts; the
-- database only bounds them, so the limits can change without a migration.
create table lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '' check (char_length(summary) <= 3000),
  key_points text[] not null default '{}' check (cardinality(key_points) <= 12),
  example text not null default '' check (char_length(example) <= 2000),
  pitfall text not null default '' check (char_length(pitfall) <= 2000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- Target of the composite foreign key below: a question can only point to
  -- a lesson of its own course.
  unique (id, course_id)
);

create index lessons_course_id_idx on lessons (course_id, position);

alter table lessons enable row level security;
revoke all on lessons from anon, authenticated;
grant all on lessons to service_role;

-- 2. Questions: lesson and per-choice explanations -------------------------

alter table questions
  add column lesson_id uuid,
  -- Why each choice is right or wrong, in the order of `choices`; empty when
  -- unknown (questions written before this migration, or by hand).
  add column choice_explanations text[] not null default '{}'
    check (cardinality(choice_explanations) in (0, 4));

-- Deleting a lesson keeps its questions: only `lesson_id` is cleared
-- (column list form of SET NULL, Postgres 15+), `course_id` stays.
alter table questions
  add constraint questions_lesson_fk
  foreign key (lesson_id, course_id)
  references lessons (id, course_id)
  on delete set null (lesson_id);

create index questions_lesson_id_idx on questions (lesson_id);

-- 3. Course overview ---------------------------------------------------------

alter table courses
  add column overview text not null default '' check (char_length(overview) <= 4000);

-- 4. Duplication copies lessons ---------------------------------------------

-- Same contract as the previous version (see 20261205210000), plus the
-- overview, the lessons and each question's lesson and choice explanations.
create or replace function fork_course(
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
    title, share_code, admin_token_hash, owner_id, subject, level, description, forked_from,
    overview
  )
  values (
    left(v_source.title, 192) || ' (copie)',
    p_share_code,
    p_admin_token_hash,
    p_owner_id,
    v_source.subject,
    v_source.level,
    v_source.description,
    v_source.id,
    v_source.overview
  )
  returning id into v_new_id;

  -- New lesson ids are drawn once (materialized) so the questions below map
  -- to the same copies that are inserted. A data-modifying CTE always runs,
  -- and the foreign key is checked at the end of the statement.
  with source_lessons as materialized (
    select l.*, gen_random_uuid() as new_id
    from lessons l
    where l.course_id = v_source.id
  ),
  copied_lessons as (
    insert into lessons (id, course_id, title, summary, key_points, example, pitfall, position)
    select new_id, v_new_id, title, summary, key_points, example, pitfall, position
    from source_lessons
  )
  insert into questions (
    course_id, prompt, choices, correct_index, explanation, difficulty, lesson_id,
    choice_explanations
  )
  select
    v_new_id, q.prompt, q.choices, q.correct_index, q.explanation, q.difficulty, s.new_id,
    q.choice_explanations
  from questions q
  left join source_lessons s on s.id = q.lesson_id
  where q.course_id = v_source.id;

  return v_new_id;
end;
$$;

-- 5. Review runs stay off the leaderboard ------------------------------------

-- Same as the previous version (see 20261205180000), except that a review run
-- ('review', REVIEW_GAME_ID in src/lib/config/game.ts) records its answers but
-- never touches `scores`: replaying one's mistakes must not earn a rank.
create or replace function record_answer(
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

  if v_game_id = 'review' then
    return v_run_points;
  end if;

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

-- 6. Mistakes of a player ----------------------------------------------------

-- Questions whose latest answer by the player, in any run (review runs
-- included), was wrong. Answering a question right later removes it.
-- Called with the secret key only.
create function list_player_mistakes(p_player_id uuid)
returns setof uuid
language sql
stable
set search_path = public
as $$
  select last.question_id
  from (
    select distinct on (a.question_id) a.question_id, a.is_correct
    from answers a
    join runs r on r.id = a.run_id
    where r.player_id = p_player_id
    order by a.question_id, a.created_at desc, a.id
  ) last
  where not last.is_correct;
$$;

revoke execute on function list_player_mistakes(uuid) from public, anon, authenticated;
grant execute on function list_player_mistakes(uuid) to service_role;
