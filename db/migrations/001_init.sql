-- App settings: one row per key. Your own tables go in 500_*.sql, 501_*.sql… (001–009 are the starter's).
create table if not exists app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
