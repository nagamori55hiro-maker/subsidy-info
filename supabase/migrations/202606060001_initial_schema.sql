create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  notification_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.user_conditions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  prefecture text not null default '',
  city text not null default '',
  industry text not null default '',
  keywords text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subsidy_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  source_type text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subsidies (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.subsidy_sources(id) on delete set null,
  title text not null,
  region text not null default '全国',
  prefecture text not null default '',
  city text not null default '',
  target text not null default '',
  summary text not null default '',
  deadline date not null,
  official_url text not null,
  content_hash text not null unique,
  detected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  subsidy_id uuid not null references public.subsidies(id) on delete cascade,
  title text not null,
  message text not null,
  matched_conditions text[] not null default '{}',
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, subsidy_id)
);

create index user_conditions_user_id_idx on public.user_conditions(user_id);
create index subsidies_deadline_idx on public.subsidies(deadline);
create index subsidies_detected_at_idx on public.subsidies(detected_at desc);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_conditions_set_updated_at
before update on public.user_conditions
for each row execute function public.set_updated_at();

create trigger subsidy_sources_set_updated_at
before update on public.subsidy_sources
for each row execute function public.set_updated_at();

create trigger subsidies_set_updated_at
before update on public.subsidies
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.create_notification_message(
  p_title text,
  p_region text,
  p_target text,
  p_deadline date,
  p_matched_conditions text[],
  p_summary text,
  p_official_url text
)
returns text
language sql
immutable
as $$
  select '【補助金情報】' || E'\n\n'
    || '名称：' || coalesce(p_title, '') || E'\n'
    || '地域：' || coalesce(p_region, '') || E'\n'
    || '対象：' || coalesce(p_target, '') || E'\n'
    || '締切：' || coalesce(to_char(p_deadline, 'YYYY/MM/DD'), '未定') || E'\n\n'
    || '一致条件：' || E'\n'
    || coalesce((select string_agg('・' || item, E'\n') from unnest(p_matched_conditions) item), '') || E'\n\n'
    || '要約：' || E'\n'
    || coalesce(p_summary, '') || E'\n\n'
    || 'URL：' || E'\n'
    || coalesce(p_official_url, '');
$$;

create or replace function public.match_user_conditions(p_user_id uuid default null)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  condition_row public.user_conditions%rowtype;
  subsidy_row public.subsidies%rowtype;
  searchable text;
  matched text[];
  inserted_count integer := 0;
begin
  for condition_row in
    select * from public.user_conditions
    where is_active = true and (p_user_id is null or user_id = p_user_id)
  loop
    for subsidy_row in select * from public.subsidies
    loop
      searchable := concat_ws(' ', subsidy_row.title, subsidy_row.target, subsidy_row.summary);

      if (condition_row.prefecture = '' or subsidy_row.prefecture = condition_row.prefecture or subsidy_row.region = '全国')
        and (condition_row.city = '' or subsidy_row.city = condition_row.city)
        and (condition_row.industry = '' or searchable ilike '%' || condition_row.industry || '%')
        and (
          cardinality(condition_row.keywords) = 0
          or exists (
            select 1 from unnest(condition_row.keywords) keyword
            where searchable ilike '%' || keyword || '%'
          )
        )
      then
        matched := array[]::text[];
        if condition_row.prefecture <> ''
          and (subsidy_row.prefecture = condition_row.prefecture or subsidy_row.region = '全国') then
          matched := array_append(matched, condition_row.prefecture);
        end if;
        if condition_row.city <> '' and subsidy_row.city = condition_row.city then
          matched := array_append(matched, condition_row.city);
        end if;
        if condition_row.industry <> '' and searchable ilike '%' || condition_row.industry || '%' then
          matched := array_append(matched, condition_row.industry);
        end if;
        matched := matched || coalesce(array(
          select keyword from unnest(condition_row.keywords) keyword
          where searchable ilike '%' || keyword || '%'
        ), array[]::text[]);

        if cardinality(matched) > 0 then
          insert into public.notifications (
            user_id, subsidy_id, title, message, matched_conditions
          )
          values (
            condition_row.user_id,
            subsidy_row.id,
            subsidy_row.title,
            public.create_notification_message(
              subsidy_row.title,
              subsidy_row.region,
              subsidy_row.target,
              subsidy_row.deadline,
              matched,
              subsidy_row.summary,
              subsidy_row.official_url
            ),
            matched
          )
          on conflict (user_id, subsidy_id) do nothing;

          if found then inserted_count := inserted_count + 1; end if;
        end if;
      end if;
    end loop;
  end loop;
  return inserted_count;
end;
$$;

alter table public.users enable row level security;
alter table public.user_conditions enable row level security;
alter table public.subsidy_sources enable row level security;
alter table public.subsidies enable row level security;
alter table public.notifications enable row level security;

create policy "users read own profile" on public.users for select using (auth.uid() = id);
create policy "users update own profile" on public.users for update using (auth.uid() = id);
create policy "conditions own rows" on public.user_conditions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "authenticated read sources" on public.subsidy_sources for select
  to authenticated using (true);
create policy "authenticated read subsidies" on public.subsidies for select
  to authenticated using (true);
create policy "notifications own rows" on public.notifications for select
  using (auth.uid() = user_id);
create policy "notifications update own rows" on public.notifications for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on function public.match_user_conditions(uuid) from public, anon, authenticated;
grant execute on function public.match_user_conditions(uuid) to service_role;
