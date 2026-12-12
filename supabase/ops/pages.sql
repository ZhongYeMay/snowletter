begin;
create table if not exists snowletter.pages_config (
  origin text primary key,
  session_secret text not null
);
create table if not exists snowletter.pages_nonces (
  key_hash text not null,
  nonce uuid not null,
  expires_at timestamptz not null,
  primary key (key_hash, nonce)
);
create index if not exists pages_nonces_expiry on snowletter.pages_nonces(expires_at);
alter table snowletter.pages_config enable row level security;
alter table snowletter.pages_nonces enable row level security;
revoke all on snowletter.pages_config, snowletter.pages_nonces from public;
insert into snowletter.pages_config(origin,session_secret)
values ('https://zhongyemay.github.io',gen_random_uuid()::text || gen_random_uuid()::text)
on conflict(origin) do nothing;
commit;
