-- One round trip for a choice answer or a timeout (ADR 0014).
--
-- Answering used to cost several database round trips (player, run, question,
-- recording, lesson). submit_choice_answer does them all in one call for the
-- answers that need no text matching: a picked choice, or a timeout (ADR 0013).
-- Typed answers keep the TypeScript grading and their own path.
--
-- The scoring rules stay in TypeScript: the caller passes the points a right
-- answer is worth for each difficulty, already adjusted for the elapsed time,
-- and the function only picks the one matching the question. Recording goes
-- through record_answer, unchanged, so its rules (question in the run, run not
-- over, one answer per question, leaderboard) still apply and raise the same
-- errors.
--
-- Returns a jsonb object: either { "error": <code> } for a refused request
-- (bad_player, run_not_found, question_not_found, choice_not_allowed), or the
-- verdict { correct, correct_index, explanation, choice_explanation, points,
-- run_points, lesson } where lesson is the lessons row, or null.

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
  -- Points of a right answer for difficulty 1, 2 and 3, elapsed time included.
  p_points_by_difficulty integer[],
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
    when v_correct and v_run.game_id <> 'review' then p_points_by_difficulty[v_question.difficulty]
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
