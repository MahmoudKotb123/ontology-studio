begin;

create table if not exists public.review_bundles (
  id uuid primary key default gen_random_uuid(),
  package_id text not null,
  package_sha256 text not null check (package_sha256 <> ''),
  source_fingerprint text not null check (source_fingerprint <> ''),
  snapshot_version text not null,
  snapshot_manifest_sha256 text not null check (snapshot_manifest_sha256 <> ''),
  review_contract jsonb not null,
  manifest_valid boolean not null default false,
  created_at timestamptz not null default now(),
  constraint review_bundles_hash_shape check (package_sha256 ~ '^[a-f0-9]{64}$'),
  unique (package_id, package_sha256)
);

create table if not exists public.review_assignments (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.review_bundles(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  actor_role text not null,
  scope text[] not null default array['*']::text[],
  active_from timestamptz not null default now(),
  active_through timestamptz,
  unique (bundle_id, user_id, actor_role)
);

create table if not exists public.review_events (
  event_id uuid primary key default gen_random_uuid(),
  event_type text not null,
  bundle_id uuid not null references public.review_bundles(id) on delete restrict,
  package_sha256 text not null,
  question_id text not null,
  actor_github_id text not null,
  actor_role text not null,
  payload jsonb not null,
  previous_event_id uuid references public.review_events(event_id) on delete restrict,
  resulting_state text not null,
  event_hash_material text not null,
  event_hash text not null,
  occurred_at_utc timestamptz not null default now(),
  constraint review_events_hash_shape check (event_hash ~ '^[a-f0-9]{64}$')
);

create unique index if not exists review_events_one_child_idx
  on public.review_events(previous_event_id, package_sha256, question_id)
  where previous_event_id is not null;

create unique index if not exists review_events_one_root_idx
  on public.review_events(bundle_id, package_sha256, question_id)
  where previous_event_id is null
    and event_type not in ('checkpoint-created', 'checkpoint-restored');

create table if not exists public.review_checkpoints (
  checkpoint_id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.review_bundles(id) on delete restrict,
  package_sha256 text not null,
  selected_event_id uuid references public.review_events(event_id) on delete restrict,
  checkpoint jsonb not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.review_bundles enable row level security;
alter table public.review_assignments enable row level security;
alter table public.review_events enable row level security;
alter table public.review_checkpoints enable row level security;

revoke all on table public.review_bundles from anon, authenticated;
revoke all on table public.review_assignments from anon, authenticated;
revoke all on table public.review_events from anon, authenticated;
revoke all on table public.review_checkpoints from anon, authenticated;
grant select on table public.review_bundles to authenticated;
grant select on table public.review_assignments to authenticated;
grant select on table public.review_events to authenticated;
grant select on table public.review_checkpoints to authenticated;

drop policy if exists "Assigned reviewer reads bundle" on public.review_bundles;
create policy "Assigned reviewer reads bundle"
on public.review_bundles
for select
to authenticated
using (
  exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = review_bundles.id
      and assignment.user_id = (select auth.uid())
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
  )
);

drop policy if exists "Reviewer reads own assignment" on public.review_assignments;
create policy "Reviewer reads own assignment"
on public.review_assignments
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Assigned reviewer reads events" on public.review_events;
create policy "Assigned reviewer reads events"
on public.review_events
for select
to authenticated
using (
  exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = review_events.bundle_id
      and assignment.user_id = (select auth.uid())
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
      and (
        '*' = any(assignment.scope)
        or review_events.question_id = any(assignment.scope)
      )
  )
);

drop policy if exists "Assigned reviewer reads checkpoints" on public.review_checkpoints;
create policy "Assigned reviewer reads checkpoints"
on public.review_checkpoints
for select
to authenticated
using (
  exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = review_checkpoints.bundle_id
      and assignment.user_id = (select auth.uid())
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
  )
);

create or replace function private.review_actor_github_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select identities.provider_id
  from auth.identities as identities
  where identities.user_id = (select auth.uid())
    and identities.provider = 'github'
  limit 1;
$$;

revoke all on function private.review_actor_github_id() from public, anon, authenticated;

create or replace function private.review_bundle_for_write(
  p_bundle_id text,
  p_package_sha256 text
)
returns public.review_bundles
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_bundle public.review_bundles;
begin
  select *
  into v_bundle
  from public.review_bundles
  where package_id = p_bundle_id
    and package_sha256 = p_package_sha256
    and manifest_valid
  for share;
  if not found then
    raise exception 'Review bundle is missing, stale or manifest-invalid' using errcode = '22023';
  end if;
  return v_bundle;
end;
$$;

revoke all on function private.review_bundle_for_write(text, text) from public, anon, authenticated;

create or replace function private.review_next_state(
  p_current text,
  p_event_type text
)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_current = 'open' and p_event_type = 'response-saved' then 'answered'
    when p_current = 'open' and p_event_type = 'needs-evidence' then 'needs-evidence'
    when p_current = 'open' and p_event_type = 'decision-deferred' then 'deferred'
    when p_current = 'answered' and p_event_type = 'response-saved' then 'answered'
    when p_current = 'answered' and p_event_type = 'decision-approved' then 'approved'
    when p_current = 'answered' and p_event_type = 'decision-rejected' then 'rejected'
    when p_current = 'answered' and p_event_type = 'decision-not-applicable' then 'not-applicable'
    when p_current = 'needs-evidence' and p_event_type = 'response-saved' then 'answered'
    when p_current = 'deferred' and p_event_type = 'decision-reopened' then 'open'
    when p_current = 'approved' and p_event_type = 'decision-reopened' then 'open'
    when p_current = 'rejected' and p_event_type = 'decision-reopened' then 'open'
    else null
  end;
$$;

revoke all on function private.review_next_state(text, text) from public, anon, authenticated;

create or replace function public.save_review_event(
  p_event_type text,
  p_bundle_id text,
  p_package_sha256 text,
  p_question_id text,
  p_actor_role text,
  p_payload jsonb,
  p_previous_event_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bundle public.review_bundles;
  v_owner uuid := (select auth.uid());
  v_latest public.review_events;
  v_state text := 'open';
  v_next_state text;
  v_event public.review_events;
  v_event_material text;
  v_actor_id text := private.review_actor_github_id();
  v_contract_item jsonb;
begin
  if not private.is_allowed_github_user() or v_actor_id is null then
    raise exception 'GitHub identity is not authorized' using errcode = '42501';
  end if;
  v_bundle := private.review_bundle_for_write(p_bundle_id, p_package_sha256);
  if p_question_id is null or p_question_id = '' then
    raise exception 'Question id is required' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = v_bundle.id
      and assignment.user_id = v_owner
      and assignment.actor_role = p_actor_role
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
      and ('*' = any(assignment.scope) or p_question_id = any(assignment.scope))
  ) then
    raise exception 'Reviewer is not assigned to this package question and role' using errcode = '42501';
  end if;
  select contract_item
  into v_contract_item
  from (
    select jsonb_array_elements(
      coalesce(v_bundle.review_contract -> 'questions', '[]'::jsonb)
    ) as contract_item
    union all
    select jsonb_array_elements(
      coalesce(v_bundle.review_contract -> 'specialist_packets', '[]'::jsonb)
    )
  ) as contract_items
  where contract_item ->> 'question_id' = p_question_id
    or contract_item ->> 'packet_id' = p_question_id
    or contract_item ->> 'id' = p_question_id
  limit 1;
  if not found then
    raise exception 'Question id is not registered in the immutable review contract' using errcode = '22023';
  end if;
  if nullif(p_payload ->> 'question_id', '') is not null
    and p_payload ->> 'question_id' <> p_question_id then
    raise exception 'Payload question id does not match the event target' using errcode = '22023';
  end if;
  if p_payload ? 'selected_option'
    and (v_contract_item ? 'options')
    and not exists (
      select 1
      from jsonb_array_elements_text(v_contract_item -> 'options') as allowed_option
      where allowed_option = p_payload ->> 'selected_option'
    ) then
    raise exception 'Selected option is not allowed by the immutable review contract' using errcode = '22023';
  end if;
  if p_event_type = any(array[
    'decision-approved',
    'decision-rejected',
    'decision-not-applicable'
  ]::text[]) then
    if p_actor_role not in ('business-approver', 'ontology-approver') then
      raise exception 'Approval events require an authorized approver role' using errcode = '42501';
    end if;
    if nullif(p_payload ->> 'review_reference', '') is null then
      raise exception 'Approval events require a review reference' using errcode = '22023';
    end if;
  end if;
  if p_event_type = any(array[
    'response-saved',
    'needs-evidence',
    'decision-deferred'
  ]::text[]) and p_actor_role not in (
    'owner',
    'data-owner',
    'ontology-specialist',
    'product-specialist'
  ) then
    raise exception 'Response events require an assigned owner or specialist role' using errcode = '42501';
  end if;
  select *
  into v_latest
  from public.review_events
  where bundle_id = v_bundle.id
    and package_sha256 = p_package_sha256
    and question_id = p_question_id
  order by occurred_at_utc desc, event_id desc
  limit 1
  for update;
  if found then
    v_state := v_latest.resulting_state;
    if p_previous_event_id is distinct from v_latest.event_id then
      raise exception 'Review revision conflict; reload the latest event' using errcode = '40001';
    end if;
  elsif p_previous_event_id is not null then
    raise exception 'Previous event is not valid for this question' using errcode = '40001';
  end if;
  v_next_state := private.review_next_state(v_state, p_event_type);
  if v_next_state is null then
    raise exception 'Forbidden review state transition' using errcode = '22023';
  end if;
  if p_event_type = 'decision-reopened' and not (
    (
      v_state = 'deferred'
      and p_actor_role in (
        'owner',
        'data-owner',
        'ontology-specialist',
        'product-specialist',
        'business-approver',
        'ontology-approver'
      )
    )
    or (
      v_state in ('approved', 'rejected')
      and p_actor_role in ('business-approver', 'ontology-approver')
    )
  ) then
    raise exception 'Reopen event requires the role authorized for the current state' using errcode = '42501';
  end if;
  if p_event_type = 'response-saved' and (
    nullif(p_payload ->> 'selected_option', '') is null
    or nullif(p_payload ->> 'answer', '') is null
    or nullif(p_payload ->> 'rationale', '') is null
    or nullif(p_payload ->> 'review_reference', '') is null
    or nullif(p_payload ->> 'decision_owner', '') is null
  ) then
    raise exception 'Saved response is incomplete' using errcode = '22023';
  end if;
  if p_event_type = 'needs-evidence' and (
    nullif(p_payload ->> 'missing_evidence', '') is null
    or nullif(p_payload ->> 'requested_owner', '') is null
  ) then
    raise exception 'Needs-evidence event is incomplete' using errcode = '22023';
  end if;
  if p_event_type = 'decision-deferred' and (
    nullif(p_payload ->> 'deferral_reason', '') is null
    or nullif(p_payload ->> 'dependency', '') is null
  ) then
    raise exception 'Deferred event is incomplete' using errcode = '22023';
  end if;
  v_event_material := concat_ws(
    chr(10),
    p_event_type,
    v_bundle.id::text,
    p_package_sha256,
    p_question_id,
    v_actor_id,
    p_actor_role,
    p_payload::text,
    coalesce(p_previous_event_id::text, '')
  );
  insert into public.review_events (
    event_type,
    bundle_id,
    package_sha256,
    question_id,
    actor_github_id,
    actor_role,
    payload,
    previous_event_id,
    resulting_state,
    event_hash_material,
    event_hash
  )
  values (
    p_event_type,
    v_bundle.id,
    p_package_sha256,
    p_question_id,
    v_actor_id,
    p_actor_role,
    p_payload,
    p_previous_event_id,
    v_next_state,
    v_event_material,
    encode(sha256(convert_to(v_event_material, 'UTF8')), 'hex')
  )
  returning * into v_event;
  return to_jsonb(v_event);
end;
$$;

revoke all on function public.save_review_event(text, text, text, text, text, jsonb, uuid) from public, anon;
grant execute on function public.save_review_event(text, text, text, text, text, jsonb, uuid) to authenticated;

create or replace function public.approve_review_decision(
  p_bundle_id text,
  p_package_sha256 text,
  p_question_id text,
  p_actor_role text,
  p_review_reference text,
  p_previous_event_id uuid,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
  v_payload jsonb;
begin
  if nullif(p_review_reference, '') is null then
    raise exception 'Approval requires a review reference' using errcode = '22023';
  end if;
  if p_actor_role <> 'business-approver' then
    raise exception 'Only an authorized business approver may approve a business decision' using errcode = '42501';
  end if;
  if p_previous_event_id is null then
    raise exception 'Approval requires the prior answered event' using errcode = '22023';
  end if;
  v_payload := coalesce(p_payload, '{}'::jsonb) || jsonb_build_object(
    'review_reference', p_review_reference
  );
  return public.save_review_event(
    'decision-approved',
    p_bundle_id,
    p_package_sha256,
    p_question_id,
    p_actor_role,
    v_payload,
    p_previous_event_id
  );
end;
$$;

revoke all on function public.approve_review_decision(text, text, text, text, text, uuid, jsonb) from public, anon;
grant execute on function public.approve_review_decision(text, text, text, text, text, uuid, jsonb) to authenticated;

create or replace function public.create_review_checkpoint(
  p_bundle_id text,
  p_package_sha256 text,
  p_selected_event_id uuid,
  p_checkpoint jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bundle public.review_bundles;
  v_row public.review_checkpoints;
begin
  v_bundle := private.review_bundle_for_write(p_bundle_id, p_package_sha256);
  if not exists (
    select 1
    from public.review_events
    where event_id = p_selected_event_id
      and bundle_id = v_bundle.id
      and package_sha256 = p_package_sha256
  ) then
    raise exception 'Checkpoint selects an unknown or stale review event' using errcode = '22023';
  end if;
  if p_checkpoint #>> '{review,package_sha256}' is distinct from p_package_sha256 then
    raise exception 'Checkpoint package hash does not match the review bundle' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = v_bundle.id
      and assignment.user_id = (select auth.uid())
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
  ) then
    raise exception 'Checkpoint creator is not assigned to this review bundle' using errcode = '42501';
  end if;
  insert into public.review_checkpoints (
    bundle_id,
    package_sha256,
    selected_event_id,
    checkpoint,
    created_by
  )
  values (
    v_bundle.id,
    p_package_sha256,
    p_selected_event_id,
    p_checkpoint,
    (select auth.uid())
  )
  returning * into v_row;
  return to_jsonb(v_row);
end;
$$;

revoke all on function public.create_review_checkpoint(text, text, uuid, jsonb) from public, anon;
grant execute on function public.create_review_checkpoint(text, text, uuid, jsonb) to authenticated;

create or replace function public.restore_review_checkpoint(
  p_bundle_id text,
  p_package_sha256 text,
  p_checkpoint_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bundle public.review_bundles;
  v_checkpoint public.review_checkpoints;
  v_event public.review_events;
begin
  v_bundle := private.review_bundle_for_write(p_bundle_id, p_package_sha256);
  select *
  into v_checkpoint
  from public.review_checkpoints
  where checkpoint_id = p_checkpoint_id
    and bundle_id = v_bundle.id
    and package_sha256 = p_package_sha256;
  if not found then
    raise exception 'Checkpoint is stale or does not belong to this review bundle' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.review_assignments as assignment
    where assignment.bundle_id = v_bundle.id
      and assignment.user_id = (select auth.uid())
      and assignment.actor_role = 'system-administrator'
      and assignment.active_from <= now()
      and (assignment.active_through is null or assignment.active_through > now())
  ) then
    raise exception 'Reviewer is not assigned as the review system administrator' using errcode = '42501';
  end if;
  insert into public.review_events (
    event_type,
    bundle_id,
    package_sha256,
    question_id,
    actor_github_id,
    actor_role,
    payload,
    resulting_state,
    event_hash_material,
    event_hash
  )
  values (
    'checkpoint-restored',
    v_bundle.id,
    p_package_sha256,
    'checkpoint',
    private.review_actor_github_id(),
    'system-administrator',
    jsonb_build_object('checkpoint_id', p_checkpoint_id),
    'restored',
    concat_ws(chr(10), 'checkpoint-restored', v_bundle.id::text, p_checkpoint_id::text),
    encode(sha256(convert_to(
      concat_ws(chr(10), 'checkpoint-restored', v_bundle.id::text, p_checkpoint_id::text),
      'UTF8'
    )), 'hex')
  )
  returning * into v_event;
  return jsonb_build_object(
    'checkpoint', v_checkpoint.checkpoint,
    'event', to_jsonb(v_event)
  );
end;
$$;

revoke all on function public.restore_review_checkpoint(text, text, uuid) from public, anon;
grant execute on function public.restore_review_checkpoint(text, text, uuid) to authenticated;

create or replace function public.export_review_decisions(
  p_bundle_id text,
  p_package_sha256 text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(event_rows) order by event_rows.occurred_at_utc, event_rows.event_id), '[]'::jsonb)
  from public.review_events as event_rows
  where exists (
    select 1
    from public.review_bundles as bundle
    where bundle.id = event_rows.bundle_id
      and bundle.package_id = p_bundle_id
      and bundle.package_sha256 = p_package_sha256
      and bundle.manifest_valid
      and event_rows.package_sha256 = p_package_sha256
      and exists (
        select 1
        from public.review_assignments as assignment
        where assignment.bundle_id = bundle.id
          and assignment.user_id = (select auth.uid())
          and assignment.active_from <= now()
          and (assignment.active_through is null or assignment.active_through > now())
          and (
            '*' = any(assignment.scope)
            or event_rows.question_id = any(assignment.scope)
          )
      )
  );
$$;

revoke all on function public.export_review_decisions(text, text) from public, anon;
grant execute on function public.export_review_decisions(text, text) to authenticated;

commit;
