-- Speed of the timed games, chosen by the teacher for the whole course (ADR 0015).
--
-- "fast", "normal", "slow" scale every game duration (answer time, falls);
-- "none" removes the time limit. The values repeat GAME_SPEEDS in
-- src/lib/config/game.ts. Scoring does not change: the speed bonus still
-- depends on the absolute answer time, the same for every student of a course.
-- A duplicated course keeps its speed, like its hidden games.

alter table courses
  add column game_speed text not null default 'normal'
    constraint courses_game_speed_check check (game_speed in ('fast', 'normal', 'slow', 'none'));

-- Same contract as the previous version (see 20261206120000), plus the speed.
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
    overview, disabled_games, game_speed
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
    v_source.overview,
    v_source.disabled_games,
    v_source.game_speed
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
    choice_explanations, answer_format
  )
  select
    v_new_id, q.prompt, q.choices, q.correct_index, q.explanation, q.difficulty, s.new_id,
    q.choice_explanations, q.answer_format
  from questions q
  left join source_lessons s on s.id = q.lesson_id
  where q.course_id = v_source.id;

  return v_new_id;
end;
$$;
