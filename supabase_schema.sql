-- ============================================================
-- PPL Tracker — Schéma Supabase complet
-- À exécuter dans l'éditeur SQL de Supabase
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLE: profiles
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  pseudo text not null default '',
  diet_calories integer,
  diet_proteines integer,
  diet_glucides integer,
  diet_lipides integer,
  rest_seconds integer not null default 90,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Trigger : créer le profil automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, pseudo)
  values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- TABLE: programs
-- ============================================================
create table public.programs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('force', 'hypertrophie')),
  ppl_block text not null check (ppl_block in ('push', 'pull', 'legs')),
  created_at timestamptz not null default now()
);

alter table public.programs enable row level security;

create policy "Users can manage own programs"
  on public.programs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- TABLE: exercises
-- ============================================================
create table public.exercises (
  id uuid primary key default uuid_generate_v4(),
  program_id uuid not null references public.programs(id) on delete cascade,
  name text not null,
  muscle_group text not null default '',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

create policy "Users can manage exercises of own programs"
  on public.exercises for all
  using (
    exists (
      select 1 from public.programs
      where programs.id = exercises.program_id
        and programs.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.programs
      where programs.id = exercises.program_id
        and programs.user_id = auth.uid()
    )
  );

-- ============================================================
-- TABLE: sessions
-- ============================================================
create table public.sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid references public.programs(id) on delete set null,
  date date not null default current_date,
  duration_minutes integer,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.sessions enable row level security;

create policy "Users can manage own sessions"
  on public.sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- TABLE: sets
-- ============================================================
create table public.sets (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  set_number integer not null,
  reps integer not null,
  weight_kg numeric(6,2) not null,
  rest_seconds integer,
  created_at timestamptz not null default now()
);

alter table public.sets enable row level security;

create policy "Users can manage sets of own sessions"
  on public.sets for all
  using (
    exists (
      select 1 from public.sessions
      where sessions.id = sets.session_id
        and sessions.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.sessions
      where sessions.id = sets.session_id
        and sessions.user_id = auth.uid()
    )
  );

-- ============================================================
-- TABLE: weigh_ins
-- ============================================================
create table public.weigh_ins (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  weight_kg numeric(5,2) not null,
  created_at timestamptz not null default now(),
  unique(user_id, date)
);

alter table public.weigh_ins enable row level security;

create policy "Users can manage own weigh_ins"
  on public.weigh_ins for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- VUE utile : volume total par séance
-- ============================================================
create or replace view public.session_volumes as
select
  s.id as session_id,
  s.user_id,
  s.date,
  s.program_id,
  s.duration_minutes,
  p.name as program_name,
  p.type as program_type,
  p.ppl_block,
  coalesce(sum(st.reps * st.weight_kg), 0) as total_volume_kg,
  count(distinct st.exercise_name) as exercise_count,
  count(st.id) as total_sets
from public.sessions s
left join public.programs p on p.id = s.program_id
left join public.sets st on st.session_id = s.id
group by s.id, s.user_id, s.date, s.program_id, s.duration_minutes,
         p.name, p.type, p.ppl_block;

-- ============================================================
-- INDEX pour les performances
-- ============================================================
create index idx_sessions_user_id on public.sessions(user_id);
create index idx_sessions_date on public.sessions(date desc);
create index idx_sets_session_id on public.sets(session_id);
create index idx_sets_exercise_name on public.sets(exercise_name);
create index idx_weigh_ins_user_date on public.weigh_ins(user_id, date desc);
create index idx_programs_user_id on public.programs(user_id);
create index idx_exercises_program_id on public.exercises(program_id);
