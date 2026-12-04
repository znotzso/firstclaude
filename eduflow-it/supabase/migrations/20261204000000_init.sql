-- EduFlow IT · initial schema
-- Business rules (who may move an idea where) are enforced in the app's
-- Server Actions (lib/services.ts). Row Level Security below is the safety net:
-- it limits what each role can read and write even if a request bypasses the UI.

create extension if not exists pg_trgm;

-- ------------------------------------------------------------------
-- Enums
-- ------------------------------------------------------------------
create type public.user_role as enum ('admin', 'manager', 'reviewer', 'sales', 'proposer');
create type public.segment as enum ('individual', 'enterprise');
create type public.idea_status as enum ('draft', 'submitted', 'building', 'review', 'b2b_pending', 'approved', 'launched', 'rejected', 'archived');
create type public.tag_color as enum ('blue', 'amber', 'violet', 'rose', 'emerald');
create type public.delivery_mode as enum ('online', 'offline', 'inhouse', 'hybrid');
create type public.recommendation as enum ('approve', 'revise', 'reject');
create type public.approval_kind as enum ('expert', 'business', 'partner');
create type public.approval_decision as enum ('approved', 'changes');

-- ------------------------------------------------------------------
-- Profiles (one per auth user)
-- ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  role public.user_role not null default 'proposer',
  title text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  first_user boolean;
begin
  select not exists (select 1 from public.profiles) into first_user;
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case when first_user then 'admin'::public.user_role else 'proposer'::public.user_role end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helpers (security definer so policies can call them without recursion)
create or replace function public.my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.my_role() in ('admin', 'manager'), false)
$$;

-- ------------------------------------------------------------------
-- Taxonomy
-- ------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  tag_color public.tag_color not null default 'blue'
);

create table public.review_criteria (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  weight int not null check (weight between 0 and 100),
  active boolean not null default true,
  sort_order int not null default 0
);

-- ------------------------------------------------------------------
-- Partners
-- ------------------------------------------------------------------
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,
  contact_name text,
  contact_email text,
  notes text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- Ideas
-- ------------------------------------------------------------------
create sequence public.idea_code_seq start 100;

create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('IDEA-' || nextval('public.idea_code_seq')),
  title text not null,
  summary text not null default '',
  objectives text not null default '',
  segment public.segment not null,
  category_id uuid not null references public.categories (id),
  partner_id uuid references public.partners (id) on delete set null,
  delivery_mode public.delivery_mode not null default 'online',
  target_learners int not null default 0,
  planned_hours int not null default 0,
  status public.idea_status not null default 'draft',
  revision_requested boolean not null default false,
  owner_id uuid not null references public.profiles (id),
  kanban_position double precision not null default extract(epoch from now()) * -1,
  planned_launch timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  decided_at timestamptz
);
create index ideas_status_idx on public.ideas (status);
create index ideas_title_trgm on public.ideas using gin (title gin_trgm_ops);

create table public.idea_modules (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  title text not null,
  description text not null default '',
  hours numeric(6, 1) not null default 0,
  lab_hours numeric(6, 1) not null default 0,
  sort_order int not null default 0
);
create index idea_modules_idea_idx on public.idea_modules (idea_id);

create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  from_status public.idea_status,
  to_status public.idea_status not null,
  actor_id uuid references public.profiles (id),
  actor_name text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);
create index status_history_idea_idx on public.status_history (idea_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  name text not null,
  size bigint not null default 0,
  storage_path text,
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- Reviews & approvals
-- ------------------------------------------------------------------
create table public.review_assignments (
  idea_id uuid not null references public.ideas (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id),
  assigned_at timestamptz not null default now(),
  due_at timestamptz,
  primary key (idea_id, reviewer_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id),
  recommendation public.recommendation not null,
  comment text not null default '',
  scores jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  unique (idea_id, reviewer_id)
);

create table public.b2b_approvals (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  kind public.approval_kind not null,
  decision public.approval_decision not null,
  note text not null default '',
  decided_by uuid references public.profiles (id),
  decided_by_name text not null default '',
  decided_at timestamptz not null default now()
);

create table public.partner_tokens (
  token text primary key,
  idea_id uuid not null references public.ideas (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

-- ------------------------------------------------------------------
-- Meetings & notifications
-- ------------------------------------------------------------------
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text not null default '',
  notes text not null default '',
  idea_ids uuid[] not null default '{}',
  attendee_ids uuid[] not null default '{}',
  created_by uuid not null references public.profiles (id),
  reminder_sent_at timestamptz
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  idea_code text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- Duplicate hints
create or replace function public.similar_ideas(q text, exclude uuid default null)
returns table (code text, title text, status public.idea_status)
language sql
stable
as $$
  select i.code, i.title, i.status
  from public.ideas i
  where (exclude is null or i.id <> exclude)
    and similarity(i.title, q) > 0.3
  order by similarity(i.title, q) desc
  limit 3
$$;

-- ------------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.review_criteria enable row level security;
alter table public.partners enable row level security;
alter table public.ideas enable row level security;
alter table public.idea_modules enable row level security;
alter table public.status_history enable row level security;
alter table public.comments enable row level security;
alter table public.attachments enable row level security;
alter table public.review_assignments enable row level security;
alter table public.reviews enable row level security;
alter table public.b2b_approvals enable row level security;
alter table public.partner_tokens enable row level security;
alter table public.meetings enable row level security;
alter table public.notifications enable row level security;

-- Profiles
create policy "profiles readable by members" on public.profiles
  for select to authenticated using (true);
create policy "users edit own profile, not role" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());
create policy "admins edit any profile" on public.profiles
  for update to authenticated
  using (public.my_role() = 'admin') with check (true);

-- Taxonomy
create policy "categories readable" on public.categories
  for select to authenticated using (true);
create policy "admins manage categories" on public.categories
  for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
create policy "criteria readable" on public.review_criteria
  for select to authenticated using (true);
create policy "admins manage criteria" on public.review_criteria
  for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Partners
create policy "partners readable" on public.partners
  for select to authenticated using (true);
-- Anyone may add a partner while proposing an idea; only managers and sales edit them.
create policy "members add partners" on public.partners
  for insert to authenticated with check (true);
create policy "managers and sales edit partners" on public.partners
  for update to authenticated
  using (public.is_manager() or public.my_role() = 'sales')
  with check (public.is_manager() or public.my_role() = 'sales');
create policy "managers delete partners" on public.partners
  for delete to authenticated using (public.is_manager());

-- Ideas: drafts are private to their owner
create policy "ideas readable" on public.ideas
  for select to authenticated
  using (status <> 'draft' or owner_id = auth.uid() or public.is_manager());
create policy "members create own ideas" on public.ideas
  for insert to authenticated
  with check (owner_id = auth.uid());
create policy "managers update ideas" on public.ideas
  for update to authenticated
  using (public.is_manager()) with check (true);
create policy "owners update early-stage ideas" on public.ideas
  for update to authenticated
  using (owner_id = auth.uid() and status in ('draft', 'submitted', 'building'))
  with check (owner_id = auth.uid() and status in ('draft', 'submitted', 'building', 'review'));
create policy "sales update ideas awaiting B2B" on public.ideas
  for update to authenticated
  using (public.my_role() = 'sales' and status = 'b2b_pending')
  with check (status in ('b2b_pending', 'building', 'approved'));

create policy "modules readable" on public.idea_modules
  for select to authenticated
  using (exists (select 1 from public.ideas i where i.id = idea_id));
create policy "owners and managers edit modules" on public.idea_modules
  for all to authenticated
  using (public.is_manager() or exists (select 1 from public.ideas i where i.id = idea_id and i.owner_id = auth.uid()))
  with check (public.is_manager() or exists (select 1 from public.ideas i where i.id = idea_id and i.owner_id = auth.uid()));

create policy "history readable" on public.status_history
  for select to authenticated using (true);
create policy "members write history as themselves" on public.status_history
  for insert to authenticated with check (actor_id = auth.uid());

create policy "comments readable" on public.comments
  for select to authenticated using (true);
create policy "members comment as themselves" on public.comments
  for insert to authenticated with check (author_id = auth.uid());

create policy "attachments readable" on public.attachments
  for select to authenticated using (true);
create policy "members upload as themselves" on public.attachments
  for insert to authenticated with check (uploaded_by = auth.uid());
create policy "uploader or manager deletes" on public.attachments
  for delete to authenticated using (uploaded_by = auth.uid() or public.is_manager());

-- Reviews
create policy "assignments readable" on public.review_assignments
  for select to authenticated using (true);
create policy "managers assign reviewers" on public.review_assignments
  for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

create policy "reviews readable" on public.reviews
  for select to authenticated using (true);
create policy "assigned reviewers write own review" on public.reviews
  for all to authenticated
  using (reviewer_id = auth.uid())
  with check (
    reviewer_id = auth.uid()
    and exists (select 1 from public.review_assignments a where a.idea_id = reviews.idea_id and a.reviewer_id = auth.uid())
  );

create policy "approvals readable" on public.b2b_approvals
  for select to authenticated using (true);
create policy "managers and sales record approvals" on public.b2b_approvals
  for insert to authenticated
  with check (public.is_manager() or (public.my_role() = 'sales' and kind in ('business', 'partner')));

-- Partner tokens are read by the public confirmation page through the
-- service-role key on the server, never by the browser.
create policy "managers and sales manage tokens" on public.partner_tokens
  for all to authenticated
  using (public.is_manager() or public.my_role() = 'sales')
  with check (public.is_manager() or public.my_role() = 'sales');

create policy "meetings readable" on public.meetings
  for select to authenticated using (true);
create policy "managers manage meetings" on public.meetings
  for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

create policy "own notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "mark own notifications read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members notify others" on public.notifications
  for insert to authenticated with check (true);

-- ------------------------------------------------------------------
-- Storage: private bucket for attachments
-- ------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

create policy "members read attachments" on storage.objects
  for select to authenticated using (bucket_id = 'attachments');
create policy "members upload attachments" on storage.objects
  for insert to authenticated with check (bucket_id = 'attachments');
create policy "members delete own attachments" on storage.objects
  for delete to authenticated using (bucket_id = 'attachments' and owner = auth.uid());

-- ------------------------------------------------------------------
-- Realtime: the Kanban board listens to idea changes
-- ------------------------------------------------------------------
alter publication supabase_realtime add table public.ideas;
alter publication supabase_realtime add table public.notifications;
