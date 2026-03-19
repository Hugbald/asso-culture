-- ============================================================
-- Association Culturelle — Initial Database Schema
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  bio text,
  role text not null default 'member' check (role in ('admin', 'organizer', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Anyone authenticated can read profiles
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

-- Users can update their own profile (except role)
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Only admins can update any profile (including role changes)
create policy "Admins can update any profile"
  on public.profiles for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Auto-insert on auth.users creation
create policy "Allow insert for new users"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Trigger: auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger: auto-update updated_at
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.update_updated_at();

-- ============================================================
-- POSTS (announcements + questions)
-- ============================================================
create table public.posts (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('announcement', 'question')),
  title text not null,
  content text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create policy "Posts viewable by authenticated" on public.posts
  for select using (auth.role() = 'authenticated');

create policy "Admins and organizers can create announcements" on public.posts
  for insert with check (
    auth.uid() = author_id
    and (
      type = 'question'
      or exists (
        select 1 from public.profiles
        where id = auth.uid() and role in ('admin', 'organizer')
      )
    )
  );

create policy "Authors can update own posts" on public.posts
  for update using (auth.uid() = author_id);

create policy "Admins can delete any post" on public.posts
  for delete using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create trigger posts_updated_at
  before update on public.posts
  for each row execute function public.update_updated_at();

-- ============================================================
-- COMMENTS
-- ============================================================
create table public.comments (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.comments enable row level security;

create policy "Comments viewable by authenticated" on public.comments
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can comment" on public.comments
  for insert with check (auth.uid() = author_id);

create policy "Authors can delete own comments" on public.comments
  for delete using (auth.uid() = author_id);

-- ============================================================
-- REACTIONS
-- ============================================================
create table public.reactions (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'like',
  created_at timestamptz not null default now(),
  unique(post_id, author_id)
);

alter table public.reactions enable row level security;

create policy "Reactions viewable by authenticated" on public.reactions
  for select using (auth.role() = 'authenticated');

create policy "Users can react" on public.reactions
  for insert with check (auth.uid() = author_id);

create policy "Users can remove own reactions" on public.reactions
  for delete using (auth.uid() = author_id);

-- ============================================================
-- SURVEYS
-- ============================================================
create table public.surveys (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.surveys enable row level security;

create policy "Surveys viewable by authenticated" on public.surveys
  for select using (auth.role() = 'authenticated');

create policy "Admins and organizers can create surveys" on public.surveys
  for insert with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'organizer')
    )
  );

create policy "Authors can update own surveys" on public.surveys
  for update using (auth.uid() = author_id);

create trigger surveys_updated_at
  before update on public.surveys
  for each row execute function public.update_updated_at();

-- ============================================================
-- SURVEY QUESTIONS
-- ============================================================
create table public.survey_questions (
  id uuid primary key default uuid_generate_v4(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  type text not null check (type in ('date_poll', 'multiple_choice', 'yes_no', 'free_text')),
  label text not null,
  options jsonb not null default '[]',
  order_index int not null default 0
);

alter table public.survey_questions enable row level security;

create policy "Survey questions viewable by authenticated" on public.survey_questions
  for select using (auth.role() = 'authenticated');

create policy "Survey authors can manage questions" on public.survey_questions
  for all using (
    exists (
      select 1 from public.surveys s
      where s.id = survey_id and s.author_id = auth.uid()
    )
  );

-- ============================================================
-- SURVEY RESPONSES
-- ============================================================
create table public.survey_responses (
  id uuid primary key default uuid_generate_v4(),
  question_id uuid not null references public.survey_questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer jsonb not null default '""',
  created_at timestamptz not null default now(),
  unique(question_id, user_id)
);

alter table public.survey_responses enable row level security;

create policy "Responses viewable by authenticated" on public.survey_responses
  for select using (auth.role() = 'authenticated');

create policy "Users can respond" on public.survey_responses
  for insert with check (auth.uid() = user_id);

create policy "Users can update own responses" on public.survey_responses
  for update using (auth.uid() = user_id);

-- ============================================================
-- EVENTS
-- ============================================================
create table public.events (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  location text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  carpooling_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events enable row level security;

create policy "Events viewable by authenticated" on public.events
  for select using (auth.role() = 'authenticated');

create policy "Admins and organizers can create events" on public.events
  for insert with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'organizer')
    )
  );

create policy "Authors can update own events" on public.events
  for update using (auth.uid() = author_id);

create trigger events_updated_at
  before update on public.events
  for each row execute function public.update_updated_at();

-- ============================================================
-- EVENT NIGHTS
-- ============================================================
create table public.event_nights (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null,
  date date not null
);

alter table public.event_nights enable row level security;

create policy "Event nights viewable by authenticated" on public.event_nights
  for select using (auth.role() = 'authenticated');

create policy "Event authors can manage nights" on public.event_nights
  for all using (
    exists (
      select 1 from public.events e
      where e.id = event_id and e.author_id = auth.uid()
    )
  );

-- ============================================================
-- EVENT MEALS
-- ============================================================
create table public.event_meals (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null,
  date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'brunch', 'snack'))
);

alter table public.event_meals enable row level security;

create policy "Event meals viewable by authenticated" on public.event_meals
  for select using (auth.role() = 'authenticated');

create policy "Event authors can manage meals" on public.event_meals
  for all using (
    exists (
      select 1 from public.events e
      where e.id = event_id and e.author_id = auth.uid()
    )
  );

-- ============================================================
-- EVENT REGISTRATIONS
-- ============================================================
create table public.event_registrations (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  night_ids uuid[] not null default '{}',
  meal_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(event_id, user_id)
);

alter table public.event_registrations enable row level security;

create policy "Registrations viewable by authenticated" on public.event_registrations
  for select using (auth.role() = 'authenticated');

create policy "Users can register" on public.event_registrations
  for insert with check (auth.uid() = user_id);

create policy "Users can update own registration" on public.event_registrations
  for update using (auth.uid() = user_id);

create trigger registrations_updated_at
  before update on public.event_registrations
  for each row execute function public.update_updated_at();

-- ============================================================
-- CARPOOL DRIVERS
-- ============================================================
create table public.carpool_drivers (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  seats_available int not null default 1,
  unique(event_id, user_id)
);

alter table public.carpool_drivers enable row level security;

create policy "Drivers viewable by authenticated" on public.carpool_drivers
  for select using (auth.role() = 'authenticated');

create policy "Users can register as driver" on public.carpool_drivers
  for insert with check (auth.uid() = user_id);

create policy "Users can update own driver entry" on public.carpool_drivers
  for update using (auth.uid() = user_id);

-- ============================================================
-- CARPOOL PASSENGERS
-- ============================================================
create table public.carpool_passengers (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  unique(event_id, user_id)
);

alter table public.carpool_passengers enable row level security;

create policy "Passengers viewable by authenticated" on public.carpool_passengers
  for select using (auth.role() = 'authenticated');

create policy "Users can register as passenger" on public.carpool_passengers
  for insert with check (auth.uid() = user_id);

-- ============================================================
-- CARPOOL ASSIGNMENTS
-- ============================================================
create table public.carpool_assignments (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid not null references public.events(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  passenger_id uuid not null references public.profiles(id) on delete cascade,
  unique(event_id, passenger_id)
);

alter table public.carpool_assignments enable row level security;

create policy "Assignments viewable by authenticated" on public.carpool_assignments
  for select using (auth.role() = 'authenticated');

create policy "Admins can manage assignments" on public.carpool_assignments
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );
