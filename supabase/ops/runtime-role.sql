-- Run with the migration owner. Assign the runtime login password separately using a secure credential.
do $$
begin
  if not exists(select 1 from pg_roles where rolname='snowletter_runtime') then
    create role snowletter_runtime nologin noinherit;
  end if;
end $$;
grant usage on schema snowletter to snowletter_runtime;
grant select, insert, update, delete on all tables in schema snowletter to snowletter_runtime;
do $$
declare item text;
begin
  foreach item in array array['trees','tree_credentials','sessions','wishes','ornaments','reports','limits']
  loop
    if not exists (select 1 from pg_policies
      where schemaname='snowletter' and tablename=item and policyname='runtime_'||replace(item,'tree_',''))
    then
      execute format('create policy %I on snowletter.%I to snowletter_runtime using (true) with check (true)',
        'runtime_'||replace(item,'tree_',''), item);
    end if;
  end loop;
end $$;
