-- Typed answers (ADR 0011).
--   1. questions get an answer format: can the right answer also be typed?
--   2. courses can hide mini-games,
--   3. answers can hold a typed answer instead of a choice,
--   4. record_answer accepts the typed answer,
--   5. duplication copies the format and the hidden games.
-- Earlier migrations are already applied and are left untouched. Every change
-- keeps the code deployed before this migration working: new columns have
-- defaults, and record_answer only gains a last parameter with a default.

-- 1. Answer format of a question ---------------------------------------------

-- Detected by the server from the choices (src/lib/game/answer-format.ts),
-- never declared by the model. 'phrase' (the default) means choices only.
alter table questions
  add column answer_format text not null default 'phrase'
    check (answer_format in ('number', 'word', 'phrase'));

-- Backfill: the same rules as detectAnswerFormat in answer-format.ts, keep
-- both in sync. Each choice is trimmed first (spaces, tab, newline, carriage
-- return and no-break space, like JS trim() for the usual cases). 'number' when all four are a
-- bare number (optional minus, digits, optional . or , decimal part of 1, 2 or
-- 4+ digits, never exactly 3: 1,000 reads as a thousands separator); else
-- 'word' when all four are letters only (no space, hyphen, apostrophe or
-- digit) with 2 to 15 characters (MIN_WORD_LENGTH, MAX_WORD_LENGTH in
-- src/lib/config/answers.ts); else 'phrase'. [[:alpha:]] accepts accented
-- letters when the database collation is a UTF-8 one (the Supabase default).
update questions
set answer_format = case
  when (
    select coalesce(bool_and(btrim(c, E' \t\n\r' || chr(160)) ~ '^-?[0-9]+([.,]([0-9]{1,2}|[0-9]{4,}))?$'), false)
    from unnest(choices) as c
  ) then 'number'
  when (
    select coalesce(
      bool_and(
        btrim(c, E' \t\n\r' || chr(160)) ~ '^[[:alpha:]]+$'
        and char_length(btrim(c, E' \t\n\r' || chr(160))) between 2 and 15
      ),
      false
    )
    from unnest(choices) as c
  ) then 'word'
  else 'phrase'
end;

create index questions_course_answer_format_idx on questions (course_id, answer_format);

-- 2. Mini-games hidden by the teacher ----------------------------------------

-- Ids of the mini-games the course does not offer (validated by the server
-- against the game registry); empty means every game is offered.
alter table courses
  add column disabled_games text[] not null default '{}';

-- 3. Answers: a choice or a typed answer -------------------------------------

alter table answers
  alter column choice_index drop not null,
  add column typed_answer text,
  add constraint answers_choice_xor_typed
    check ((choice_index is not null) <> (typed_answer is not null));

-- 4. record_answer takes the typed answer ------------------------------------

-- Same body as the previous version (see 20261206090000, with its 'review'
-- rule), plus the last parameter p_typed_answer. Its default keeps the old
-- seven-argument calls working. Dropped and created in one transaction so no
-- call ever finds the function missing.
begin;

drop function record_answer(uuid, uuid, smallint, boolean, integer, integer, integer);

create function record_answer(
  p_run_id uuid,
  p_question_id uuid,
  p_choice_index smallint,
  p_is_correct boolean,
  p_elapsed_ms integer,
  p_points integer,
  p_max_wrong integer,
  p_typed_answer text default null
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

  insert into answers (
    run_id, question_id, choice_index, typed_answer, is_correct, elapsed_ms, points
  )
  values (
    p_run_id, p_question_id, p_choice_index, p_typed_answer, p_is_correct, p_elapsed_ms, p_points
  );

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

revoke execute on function record_answer(
  uuid, uuid, smallint, boolean, integer, integer, integer, text
) from public, anon, authenticated;
grant execute on function record_answer(
  uuid, uuid, smallint, boolean, integer, integer, integer, text
) to service_role;

commit;

-- 5. Duplication copies the format and the hidden games ----------------------

-- Same contract as the previous version (see 20261206090000), plus each
-- question's answer format and the course's hidden games.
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
    overview, disabled_games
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
    v_source.disabled_games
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
