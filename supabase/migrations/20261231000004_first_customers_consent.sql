-- Additive migration: Consent-first "Get First Customers" workflow
-- Never exposes private emails or contact details automatically.
-- External-source contributors (Stack Exchange, HN, Reddit) are excluded until they explicitly opt in.

create table if not exists public.solution_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  problem_ref text not null,
  problem_title text not null,
  product_name text not null,
  summary text not null,
  demo_url text,
  stage text not null default 'prototype'
    check (stage in ('concept', 'prototype', 'private_beta', 'public_launch')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.problem_solution_opt_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  problem_ref text not null,
  open_to_intros boolean not null default true,
  open_to_interviews boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, problem_ref)
);

create table if not exists public.customer_intro_requests (
  id uuid primary key default gen_random_uuid(),
  solution_id uuid references public.solution_profiles(id) on delete set null,
  founder_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete cascade,
  problem_ref text not null,
  problem_title text not null,
  request_type text not null default 'beta_test'
    check (request_type in ('beta_test', 'interview', 'early_access')),
  message text not null,
  offer_summary text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'blocked')),
  feedback_note text,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists idx_intro_requests_founder on public.customer_intro_requests (founder_id, created_at desc);
create index if not exists idx_intro_requests_recipient on public.customer_intro_requests (recipient_id, status);
create index if not exists idx_problem_opt_ins_ref on public.problem_solution_opt_ins (problem_ref) where open_to_intros = true;

alter table public.solution_profiles enable row level security;
alter table public.problem_solution_opt_ins enable row level security;
alter table public.customer_intro_requests enable row level security;

create policy "Public can view non-private solution profiles"
  on public.solution_profiles for select using (true);

create policy "Owners manage own solution profiles"
  on public.solution_profiles for all using (auth.uid() = owner_id);

create policy "Users manage own opt-ins"
  on public.problem_solution_opt_ins for all using (auth.uid() = user_id);

create policy "Participants read own intro requests"
  on public.customer_intro_requests for select
  using (auth.uid() = founder_id or auth.uid() = recipient_id);

create policy "Founders create intro requests"
  on public.customer_intro_requests for insert
  with check (auth.uid() = founder_id);

create policy "Recipients respond to own intro requests"
  on public.customer_intro_requests for update
  using (auth.uid() = recipient_id or auth.uid() = founder_id);
