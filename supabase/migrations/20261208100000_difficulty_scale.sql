-- Difficulty on a 0 to 10 scale, instead of 1 (Facile), 2 (Moyen), 3 (Difficile).
--
-- Existing questions are moved onto the middle of each former level
-- (1 -> 2, 2 -> 5, 3 -> 8), which keeps their band: 0-3 Facile, 4-6 Moyen,
-- 7-10 Difficile. The points of a right answer grow with the level; the scoring
-- rules stay in TypeScript (src/lib/config/game.ts).
--
-- submit_choice_answer now reads the points of the question at index
-- difficulty + 1 of p_points_by_level (eleven values). The parameter is renamed,
-- which create or replace cannot do: the function is dropped and created again.
-- A code and a database that disagree on the name fail with PGRST202, which
-- takes the fallback path of ADR 0014 instead of grading wrongly.

alter table questions drop constraint questions_difficulty_check;

-- The mapping reads the old value in every row once, so 2 -> 5 is not mapped again to 8.
update questions
set difficulty = case difficulty when 1 then 2 when 2 then 5 when 3 then 8 end
where difficulty in (1, 2, 3);

alter table questions
  add constraint questions_difficulty_check check (difficulty between 0 and 10);

drop function submit_choice_answer(
  uuid, uuid, text, uuid, smallint, integer, integer[], text[], text, integer
);

create function submit_choice_answer(
  p_run_id uuid,
  p_player_id uuid,
  -- SHA-256 of the player token, computed by the caller like for the players table.
  p_token_hash text,
  p_question_id uuid,
  -- null for a timeout: always wrong, 0 points.
  p_choice_index smallint,
  -- Already clamped by the caller.
  p_elapsed_ms integer,
  -- Points of a right answer for difficulty 0 to 10 (index difficulty + 1), elapsed time included.
  p_points_by_level integer[],
  -- Games of the runs that take choices (the choice games and the review).
  p_choice_games text[],
  -- Game whose runs end after p_max_wrong wrong answers (Survie), and that number.
  p_limited_game text,
  p_max_wrong integer
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_player players%rowtype;
  v_run runs%rowtype;
  v_question questions%rowtype;
  v_correct boolean;
  v_points integer;
  v_run_points integer;
  v_lesson jsonb;
begin
  select * into v_player from players where id = p_player_id;
  if not found or v_player.token_hash <> p_token_hash then
    return jsonb_build_object('error', 'bad_player');
  end if;

  select * into v_run from runs where id = p_run_id;
  -- A run of another player looks like an unknown run.
  if not found or v_run.player_id <> v_player.id then
    return jsonb_build_object('error', 'run_not_found');
  end if;

  select * into v_question from questions where id = p_question_id;
  -- A question of another course looks like an unknown question.
  if not found or v_question.course_id <> v_run.course_id then
    return jsonb_build_object('error', 'question_not_found');
  end if;

  if p_choice_index is not null and not (v_run.game_id = any (p_choice_games)) then
    return jsonb_build_object('error', 'choice_not_allowed');
  end if;

  v_correct := p_choice_index is not null and p_choice_index = v_question.correct_index;
  -- A review teaches and does not score; a wrong answer or a timeout scores nothing.
  v_points := case
    when v_correct and v_run.game_id <> 'review' then p_points_by_level[v_question.difficulty + 1]
    else 0
  end;

  v_run_points := record_answer(
    p_run_id,
    p_question_id,
    p_choice_index,
    v_correct,
    p_elapsed_ms,
    v_points,
    case when v_run.game_id = p_limited_game then p_max_wrong end,
    null
  );

  select to_jsonb(l) into v_lesson
  from lessons l
  where l.id = v_question.lesson_id and l.course_id = v_question.course_id;

  return jsonb_build_object(
    'correct', v_correct,
    'correct_index', v_question.correct_index,
    'explanation', v_question.explanation,
    'choice_explanation',
      case
        when p_choice_index is null then ''
        else coalesce(v_question.choice_explanations[p_choice_index + 1], '')
      end,
    'points', v_points,
    'run_points', v_run_points,
    'lesson', v_lesson
  );
end;
$$;

revoke execute on function submit_choice_answer(
  uuid, uuid, text, uuid, smallint, integer, integer[], text[], text, integer
) from public, anon, authenticated;
grant execute on function submit_choice_answer(
  uuid, uuid, text, uuid, smallint, integer, integer[], text[], text, integer
) to service_role;
