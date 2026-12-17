-- A-set database, version 1.
-- Each row holds one record as JSON (the same shape the app uses), plus the institution it belongs to.
-- All reads and writes go through the A-set server, which checks every rule. Row level security is
-- switched on with no policies, so the public Supabase keys cannot read or change anything directly.
-- Run once in Supabase: Dashboard → SQL Editor → paste this file → Run.

create table if not exists public.institutions (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists institutions_institution_idx on public.institutions (institution_id);
alter table public.institutions enable row level security;

create table if not exists public.users (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists users_institution_idx on public.users (institution_id);
alter table public.users enable row level security;

create table if not exists public.year_groups (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists year_groups_institution_idx on public.year_groups (institution_id);
alter table public.year_groups enable row level security;

create table if not exists public.subjects (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subjects_institution_idx on public.subjects (institution_id);
alter table public.subjects enable row level security;

create table if not exists public.assignments (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assignments_institution_idx on public.assignments (institution_id);
alter table public.assignments enable row level security;

create table if not exists public.assessments (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assessments_institution_idx on public.assessments (institution_id);
alter table public.assessments enable row level security;

create table if not exists public.attempts (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists attempts_institution_idx on public.attempts (institution_id);
alter table public.attempts enable row level security;

create table if not exists public.incidents (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists incidents_institution_idx on public.incidents (institution_id);
alter table public.incidents enable row level security;

create table if not exists public.attendance (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists attendance_institution_idx on public.attendance (institution_id);
alter table public.attendance enable row level security;

create table if not exists public.lessons (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lessons_institution_idx on public.lessons (institution_id);
alter table public.lessons enable row level security;

create table if not exists public.tasks (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_institution_idx on public.tasks (institution_id);
alter table public.tasks enable row level security;

create table if not exists public.submissions (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists submissions_institution_idx on public.submissions (institution_id);
alter table public.submissions enable row level security;

create table if not exists public.fee_items (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fee_items_institution_idx on public.fee_items (institution_id);
alter table public.fee_items enable row level security;

create table if not exists public.payments (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_institution_idx on public.payments (institution_id);
alter table public.payments enable row level security;

create table if not exists public.space_messages (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists space_messages_institution_idx on public.space_messages (institution_id);
alter table public.space_messages enable row level security;

create table if not exists public.direct_messages (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists direct_messages_institution_idx on public.direct_messages (institution_id);
alter table public.direct_messages enable row level security;

create table if not exists public.resources (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resources_institution_idx on public.resources (institution_id);
alter table public.resources enable row level security;

create table if not exists public.study_notes (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists study_notes_institution_idx on public.study_notes (institution_id);
alter table public.study_notes enable row level security;

create table if not exists public.study_groups (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists study_groups_institution_idx on public.study_groups (institution_id);
alter table public.study_groups enable row level security;

create table if not exists public.group_posts (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_posts_institution_idx on public.group_posts (institution_id);
alter table public.group_posts enable row level security;

create table if not exists public.class_leads (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists class_leads_institution_idx on public.class_leads (institution_id);
alter table public.class_leads enable row level security;

create table if not exists public.school_events (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists school_events_institution_idx on public.school_events (institution_id);
alter table public.school_events enable row level security;

create table if not exists public.record_requests (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists record_requests_institution_idx on public.record_requests (institution_id);
alter table public.record_requests enable row level security;

create table if not exists public.guardian_links (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guardian_links_institution_idx on public.guardian_links (institution_id);
alter table public.guardian_links enable row level security;

create table if not exists public.notices (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notices_institution_idx on public.notices (institution_id);
alter table public.notices enable row level security;

create table if not exists public.licence_keys (
  id text primary key,
  institution_id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists licence_keys_institution_idx on public.licence_keys (institution_id);
alter table public.licence_keys enable row level security;

-- Institution codes must be unique (people join with them).
create unique index if not exists institutions_code_key on public.institutions (lower(data->>'code'));
-- One account per email address.
create unique index if not exists users_email_key on public.users (lower(data->>'email'));

-- Links an A-set user record to its sign-in account (Supabase Auth user id).
create table if not exists public.auth_links (
  user_id text primary key,
  auth_id text not null unique,
  email text not null unique
);
alter table public.auth_links enable row level security;

-- Only used when AUTH_PROVIDER=local (testing without Supabase Auth). Passwords are scrypt hashes.
create table if not exists public.local_auth (
  auth_id text primary key,
  email text not null unique,
  password_hash text not null
);
alter table public.local_auth enable row level security;
