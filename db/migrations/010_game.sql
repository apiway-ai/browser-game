-- The game's players, runs and scores. A player is a guest from the first second: an id from the browser and
-- an optional nickname — no e-mail, no password. is_example marks rows added so the admin page is not empty;
-- Apiway offers to delete them at the first publish.
create table if not exists game_players (
  guest_id text primary key,
  nickname text not null default '',
  games integer not null default 0,
  best integer not null default 0,
  blocked boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- A run is noted when it starts, so the server knows how long it lasted and can refuse impossible scores.
create table if not exists game_runs (
  id uuid primary key default gen_random_uuid(),
  guest_id text not null,
  started_at timestamptz not null default now(),
  finished boolean not null default false
);

create table if not exists game_scores (
  id bigserial primary key,
  guest_id text not null,
  nickname text not null default '',
  score integer not null,
  duration_ms integer not null default 0,
  removed boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists game_scores_top_idx on game_scores (score desc) where not removed;
create index if not exists game_scores_created_idx on game_scores (created_at desc);
create index if not exists game_runs_started_idx on game_runs (started_at);
