-- A-set database, version 2: "Continue with PlugNet".
-- Links an A-set account to the PlugNet account that signs in to it (PlugNet's user id, "sub").
-- Like every A-set table, only the A-set server reads it: row level security is on with no policies.
-- Run once in Supabase: Dashboard → SQL Editor → paste this file → Run (after 0001_init.sql).

create table if not exists public.plugnet_links (
  user_id text primary key,
  plugnet_sub text not null unique,
  email text not null,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz not null default now()
);
alter table public.plugnet_links enable row level security;
