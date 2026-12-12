create table if not exists snowletter.edge_proxy (
  enabled boolean primary key default true check (enabled),
  secret_hash text not null check (length(secret_hash)=64),
  origin text not null
);
alter table snowletter.edge_proxy enable row level security;
revoke all on snowletter.edge_proxy from public;
