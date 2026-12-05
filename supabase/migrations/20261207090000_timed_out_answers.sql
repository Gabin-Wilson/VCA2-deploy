-- Timed-out answers (ADR 0013).
--
-- When the time runs out in a mini-game (an asteroid lands, "Temps écoulé",
-- "Trop tard"), the game now sends a "timed out" answer so the server can
-- reveal the right answer and its explanation, as for any answer. The row
-- has neither a choice nor a typed text; it is always wrong and worth 0
-- points. Like any answer it is recorded once per question of a run (the
-- unique key stays), so a student cannot time out to read the answer and
-- then answer again. record_answer is unchanged: it inserts what it gets,
-- both p_choice_index and p_typed_answer being null for a timeout.

alter table answers
  drop constraint answers_choice_xor_typed,
  add constraint answers_choice_typed_or_timeout check (
    -- Never both a choice and a typed text.
    (choice_index is null or typed_answer is null)
    -- Neither of them: a timeout, which scores nothing.
    and (
      choice_index is not null
      or typed_answer is not null
      or (not is_correct and points = 0)
    )
  );
