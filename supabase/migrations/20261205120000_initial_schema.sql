-- Initial schema.
--
-- Security model (docs/architecture.md, ADR 0002): there are no user
-- accounts. The browser only reads the public leaderboard (`scores`) and
-- listens to it through Realtime. Every other read and write goes through
-- Next.js server routes using the secret key, which bypasses RLS. Tokens
-- (admin, player) are stored hashed so a leaked database dump is not enough
-- to impersonate anyone.

create table courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  share_code text not null unique,
  admin_token_hash text not null unique,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null,
  created_at timestamptz not null default now()
);

create index documents_course_id_idx on documents (course_id);

create table questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  prompt text not null,
  choices text[] not null check (array_length(choices, 1) = 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null default '',
  difficulty smallint not null check (difficulty between 1 and 3),
  created_at timestamptz not null default now()
);

create index questions_course_id_idx on questions (course_id);

create table players (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  token_hash text not null,
  created_at timestamptz not null default now()
);

-- Case-insensitive uniqueness so two students cannot share a displayed name.
create unique index players_course_nickname_idx on players (course_id, lower(nickname));

create table runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  game_id text not null,
  points integer not null default 0,
  started_at timestamptz not null default now()
);

create index runs_player_id_idx on runs (player_id);

create table answers (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references runs (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  choice_index smallint not null,
  is_correct boolean not null,
  elapsed_ms integer not null,
  points integer not null,
  created_at timestamptz not null default now(),
  -- A question can be answered once per run: replays cannot farm points.
  unique (run_id, question_id)
);

-- Denormalised best score per player and game, so the leaderboard is a
-- single readable table that Realtime can broadcast.
create table scores (
  course_id uuid not null references courses (id) on delete cascade,
  player_id uuid not null references players (id) on delete cascade,
  nickname text not null,
  game_id text not null,
  best_points integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (player_id, game_id)
);

create index scores_course_id_idx on scores (course_id);

-- Records one answer atomically: a crash between the three writes would
-- otherwise leave the run total and the leaderboard out of sync. A duplicate
-- answer raises a unique violation, which the caller maps to "already
-- answered". Called with the secret key only.
create function record_answer(
  p_run_id uuid,
  p_question_id uuid,
  p_choice_index smallint,
  p_is_correct boolean,
  p_elapsed_ms integer,
  p_points integer
) returns integer
language plpgsql
as $$
declare
  v_player_id uuid;
  v_course_id uuid;
  v_game_id text;
  v_nickname text;
  v_run_points integer;
begin
  insert into answers (run_id, question_id, choice_index, is_correct, elapsed_ms, points)
  values (p_run_id, p_question_id, p_choice_index, p_is_correct, p_elapsed_ms, p_points);

  update runs
  set points = points + p_points
  where id = p_run_id
  returning player_id, course_id, game_id, points
  into v_player_id, v_course_id, v_game_id, v_run_points;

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

revoke execute on function record_answer(uuid, uuid, smallint, boolean, integer, integer)
  from public, anon, authenticated;
grant execute on function record_answer(uuid, uuid, smallint, boolean, integer, integer)
  to service_role;

-- Row level security everywhere; the only browser policy is reading scores.
alter table courses enable row level security;
alter table documents enable row level security;
alter table questions enable row level security;
alter table players enable row level security;
alter table runs enable row level security;
alter table answers enable row level security;
alter table scores enable row level security;

create policy "scores are publicly readable"
  on scores for select
  to anon, authenticated
  using (true);

-- Defense in depth: Supabase grants new tables to anon by default, so remove
-- those grants in case a policy is added by mistake later.
revoke all on courses, documents, questions, players, runs, answers, scores
  from anon, authenticated;
grant select on scores to anon, authenticated;
grant all on courses, documents, questions, players, runs, answers, scores to service_role;

-- Realtime leaderboard. Full replica identity so update events carry the
-- whole row, not only the primary key.
alter table scores replica identity full;
alter publication supabase_realtime add table scores;

-- Private bucket: uploads use signed upload URLs created by the server, so
-- no storage policy is defined and the browser has no direct access.
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;
