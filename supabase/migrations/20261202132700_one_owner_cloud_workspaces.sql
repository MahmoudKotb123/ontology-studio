begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.workspaces (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  schema_version integer not null,
  title text not null,
  data jsonb not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_revision_positive check (revision > 0),
  constraint workspaces_project_id_matches check (data ->> 'id' = id)
);

create index if not exists workspaces_owner_updated_idx
  on public.workspaces(owner_id, updated_at desc);

create table if not exists public.workspace_revisions (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  revision integer not null,
  schema_version integer not null,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null,
  primary key (workspace_id, revision),
  constraint workspace_revisions_revision_positive check (revision > 0)
);

create index if not exists workspace_revisions_owner_idx
  on public.workspace_revisions(owner_id, workspace_id, revision desc);

alter table public.workspaces enable row level security;
alter table public.workspace_revisions enable row level security;

revoke all on table public.workspaces from anon, authenticated;
revoke all on table public.workspace_revisions from anon, authenticated;
grant select on table public.workspaces to authenticated;
grant select on table public.workspace_revisions to authenticated;

create or replace function private.is_allowed_github_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.identities as identities
    where identities.user_id = (select auth.uid())
      and identities.provider = 'github'
      and identities.provider_id = '306690510'
  );
$$;

revoke all on function private.is_allowed_github_user() from public, anon, authenticated;

create or replace function public.is_allowed_github_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_allowed_github_user();
$$;

revoke all on function public.is_allowed_github_user() from public, anon;
grant execute on function public.is_allowed_github_user() to authenticated;

drop policy if exists "Allowed user reads own workspaces" on public.workspaces;
create policy "Allowed user reads own workspaces"
on public.workspaces
for select
to authenticated
using (
  owner_id = (select auth.uid())
  and (select public.is_allowed_github_user())
);

drop policy if exists "Allowed user reads own revisions" on public.workspace_revisions;
create policy "Allowed user reads own revisions"
on public.workspace_revisions
for select
to authenticated
using (
  owner_id = (select auth.uid())
  and (select public.is_allowed_github_user())
);

create or replace function public.save_workspace(
  p_project jsonb,
  p_expected_revision integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.workspaces%rowtype;
  v_result public.workspaces%rowtype;
  v_id text := p_project ->> 'id';
  v_owner uuid := (select auth.uid());
begin
  if not private.is_allowed_github_user() then
    raise exception 'GitHub account is not allowed' using errcode = '42501';
  end if;

  if v_id is null or v_id = '' then
    raise exception 'Workspace id is required' using errcode = '22023';
  end if;

  select *
  into v_current
  from public.workspaces
  where id = v_id
  for update;

  if found then
    if v_current.owner_id <> v_owner then
      raise exception 'Workspace belongs to another account' using errcode = '42501';
    end if;

    if p_expected_revision is distinct from v_current.revision then
      raise exception
        'Cloud workspace changed; open the latest cloud copy before saving'
        using errcode = '40001';
    end if;

    insert into public.workspace_revisions (
      workspace_id,
      owner_id,
      revision,
      schema_version,
      title,
      data,
      created_at
    )
    values (
      v_current.id,
      v_current.owner_id,
      v_current.revision,
      v_current.schema_version,
      v_current.title,
      v_current.data,
      v_current.updated_at
    );

    update public.workspaces
    set
      schema_version = (p_project ->> 'schemaVersion')::integer,
      title = coalesce(nullif(p_project ->> 'title', ''), 'Untitled ontology'),
      data = p_project,
      revision = v_current.revision + 1,
      updated_at = now()
    where id = v_id
    returning * into v_result;

    delete from public.workspace_revisions
    where workspace_id = v_id
      and (workspace_id, revision) not in (
        select revision_rows.workspace_id, revision_rows.revision
        from public.workspace_revisions as revision_rows
        where revision_rows.workspace_id = v_id
        order by revision_rows.revision desc
        limit 3
      );
  else
    if p_expected_revision is not null then
      raise exception
        'Cloud workspace no longer exists; open or recreate it before saving'
        using errcode = '40001';
    end if;

    insert into public.workspaces (
      id,
      owner_id,
      schema_version,
      title,
      data,
      revision
    )
    values (
      v_id,
      v_owner,
      (p_project ->> 'schemaVersion')::integer,
      coalesce(nullif(p_project ->> 'title', ''), 'Untitled ontology'),
      p_project,
      1
    )
    returning * into v_result;
  end if;

  return to_jsonb(v_result);
end;
$$;

revoke all on function public.save_workspace(jsonb, integer) from public, anon;
grant execute on function public.save_workspace(jsonb, integer) to authenticated;

create or replace function public.delete_workspace(p_workspace_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
begin
  if not private.is_allowed_github_user() then
    raise exception 'GitHub account is not allowed' using errcode = '42501';
  end if;

  delete from public.workspaces
  where id = p_workspace_id
    and owner_id = v_owner;

  return found;
end;
$$;

revoke all on function public.delete_workspace(text) from public, anon;
grant execute on function public.delete_workspace(text) to authenticated;

commit;
