-- People who opened the app (from Apiway sign-in). Used to pick a responsible person.
create table if not exists app_users (
  id text primary key,
  email text not null default '',
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
