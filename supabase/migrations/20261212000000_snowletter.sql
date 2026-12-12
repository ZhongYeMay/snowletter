begin;
create schema if not exists snowletter;
set local search_path = snowletter, public;
create table if not exists trees (
 id uuid primary key, name text not null, owner text not null, welcome text not null,
 theme text not null default 'village', unlock_at timestamptz not null, tz text not null,
 show_names boolean not null default false, has_received boolean not null default false, created_at timestamptz not null default now()
);
alter table trees add column if not exists has_received boolean not null default false;
create table if not exists tree_credentials (
 tree_id uuid primary key references trees on delete cascade, recovery_hash text not null
);
create table if not exists sessions (
 tree_id uuid references trees on delete cascade, token_hash text not null,
 expires_at timestamptz not null default (now() + interval '90 days'),
 primary key (tree_id, token_hash)
);
create index if not exists sessions_token on sessions(token_hash);
create table if not exists wishes (
 id uuid primary key, tree_id uuid not null references trees on delete cascade,
 sender text not null, body text not null, created_at timestamptz not null default now(),
 read_at timestamptz, request_id uuid not null, unique(tree_id, request_id)
);
create table if not exists ornaments (
 wish_id uuid primary key references wishes on delete cascade, kind integer not null check(kind between 0 and 15),
 slot integer not null check(slot >= 0)
);
create table if not exists reports (
 wish_id uuid references wishes on delete cascade, client_hash text not null,
 created_at timestamptz not null default now(), primary key(wish_id,client_hash)
);
create table if not exists limits (
 key text primary key, hits integer not null, expires_at timestamptz not null
);
alter table trees enable row level security;
alter table tree_credentials enable row level security;
alter table sessions enable row level security;
alter table wishes enable row level security;
alter table ornaments enable row level security;
alter table reports enable row level security;
alter table limits enable row level security;
revoke all on schema snowletter from public;
revoke all on all tables in schema snowletter from public;
commit;
