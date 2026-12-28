create table if not exists profiles (
  id bigint primary key,
  name text not null,
  data jsonb not null,
  wins int not null default 0
);
alter table profiles enable row level security;
grant select, insert, update on table public.profiles to service_role;

create table if not exists ratings (
  id bigint primary key,
  name text not null,
  rating int not null default 1000,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0
);
alter table ratings enable row level security;
grant select, insert, update on table public.ratings to service_role;

create table if not exists game_ratings (
  id bigint not null,
  game text not null,
  name text not null,
  rating int not null default 1000,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  primary key (id, game)
);
alter table game_ratings enable row level security;
grant select, insert, update on table public.game_ratings to service_role;

create table if not exists tournaments (
  id text primary key,
  data jsonb not null
);
alter table tournaments enable row level security;
grant select, insert, update on table public.tournaments to service_role;

create table if not exists visits (
  id bigint primary key,
  first_seen date not null default current_date,
  last_seen date not null default current_date,
  ref bigint
);
alter table visits enable row level security;
grant select, insert, update on table public.visits to service_role;

create table if not exists activity (
  day date not null,
  id bigint not null,
  primary key (day, id)
);
alter table activity enable row level security;
grant select, insert, update on table public.activity to service_role;
