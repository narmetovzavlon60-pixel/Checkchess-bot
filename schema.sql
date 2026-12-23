create table if not exists profiles (
  id bigint primary key,
  name text not null,
  data jsonb not null,
  wins int not null default 0
);
alter table profiles enable row level security;
