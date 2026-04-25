-- InfraSketch Supabase setup
-- Run this in the Supabase SQL editor for a fresh project.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'diagram_output_format'
  ) then
    create type public.diagram_output_format as enum ('docker', 'kubernetes');
  end if;
end
$$;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update
  set email = excluded.email,
      updated_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update on auth.users
  for each row
  execute function public.handle_new_user();

create table if not exists public.diagrams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'Untitled Diagram',
  description text,
  diagram_json jsonb not null default '{"nodes":[],"edges":[]}'::jsonb,
  generated_code text,
  output_format public.diagram_output_format not null default 'docker',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  last_generated_at timestamptz,
  constraint diagrams_name_not_blank check (length(trim(name)) > 0),
  constraint diagrams_json_has_nodes check (diagram_json ? 'nodes'),
  constraint diagrams_json_has_edges check (diagram_json ? 'edges')
);

create index if not exists diagrams_user_id_updated_at_idx
  on public.diagrams (user_id, updated_at desc);

create index if not exists diagrams_output_format_idx
  on public.diagrams (output_format);

create index if not exists diagrams_diagram_json_gin_idx
  on public.diagrams
  using gin (diagram_json);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

drop trigger if exists set_diagrams_updated_at on public.diagrams;
create trigger set_diagrams_updated_at
  before update on public.diagrams
  for each row
  execute function public.handle_updated_at();

alter table public.profiles enable row level security;
alter table public.diagrams enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can view own diagrams" on public.diagrams;
create policy "Users can view own diagrams"
  on public.diagrams
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own diagrams" on public.diagrams;
create policy "Users can insert own diagrams"
  on public.diagrams
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own diagrams" on public.diagrams;
create policy "Users can update own diagrams"
  on public.diagrams
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own diagrams" on public.diagrams;
create policy "Users can delete own diagrams"
  on public.diagrams
  for delete
  using (auth.uid() = user_id);

comment on table public.profiles is 'Public user profile mirror for Supabase Auth users.';
comment on table public.diagrams is 'Saved infrastructure diagrams and latest generated output.';
comment on column public.diagrams.diagram_json is 'React Flow payload with nodes, edges, and optional viewport metadata.';
comment on column public.diagrams.generated_code is 'Last generated Docker Compose or Kubernetes YAML.';
comment on column public.diagrams.last_generated_at is 'When generated_code was last refreshed.';
