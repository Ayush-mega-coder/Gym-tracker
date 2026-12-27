-- Gym tracker database
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run again: it only creates what is missing.

-- ---------- tables ----------

create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  name           text,
  sex            text default 'm' check (sex in ('m','f')),
  age            int  check (age between 10 and 100),
  height_cm      numeric check (height_cm between 100 and 250),
  start_weight   numeric check (start_weight between 25 and 350),
  goal_weight    numeric check (goal_weight between 25 and 350),
  activity       numeric default 1.55,
  kcal_target    int,
  protein_target int,
  start_date     date default current_date,
  checklist      jsonb,
  diet_plan      jsonb,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

-- weight and body measurements, one row per person per date
create table if not exists public.body_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  weight     numeric check (weight between 25 and 350),
  waist      numeric,
  chest      numeric,
  hips       numeric,
  arm        numeric,
  thigh      numeric,
  body_fat   numeric check (body_fat between 2 and 70),
  note       text,
  created_at timestamptz default now(),
  unique (user_id, date)
);

-- each food eaten; kcal/protein/carbs/fat are per serving, qty = number of servings
create table if not exists public.food_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  meal       text default 'Other',
  name       text not null,
  unit       text,
  qty        numeric not null default 1 check (qty > 0),
  kcal       numeric not null default 0,
  protein    numeric not null default 0,
  carbs      numeric not null default 0,
  fat        numeric not null default 0,
  source     text,
  created_at timestamptz default now()
);

-- foods a person saved for themselves; grams = weight of one serving (optional)
create table if not exists public.custom_foods (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  unit       text default '1 serving',
  grams      numeric,
  kcal       numeric not null default 0,
  protein    numeric not null default 0,
  carbs      numeric not null default 0,
  fat        numeric not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.workouts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  name       text not null,
  type       text default 's' check (type in ('s','c')),
  muscle     text,
  kg         numeric,
  sets       int,
  reps       int,
  minutes    numeric,
  kcal       numeric default 0,
  created_at timestamptz default now()
);

-- checklist ticks, water glasses and ticks on the suggested split, one row per day
create table if not exists public.daily (
  user_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date     date not null,
  checks   jsonb not null default '{}',
  water    int   not null default 0,
  plan_ex  jsonb not null default '{}',
  primary key (user_id, date)
);

create index if not exists food_logs_user_date on public.food_logs (user_id, date);
create index if not exists workouts_user_date  on public.workouts  (user_id, date);
create index if not exists body_logs_user_date on public.body_logs (user_id, date);

-- ---------- row level security: everyone sees and edits only their own rows ----------

alter table public.profiles     enable row level security;
alter table public.body_logs    enable row level security;
alter table public.food_logs    enable row level security;
alter table public.custom_foods enable row level security;
alter table public.workouts     enable row level security;
alter table public.daily        enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['body_logs','food_logs','custom_foods','workouts','daily'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------- create a profile row when someone signs up ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, nullif(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- keep updated_at current
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------- let logged-in users reach the tables through the API ----------
-- (row level security above still limits every user to their own rows)
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.body_logs, public.food_logs, public.custom_foods, public.workouts, public.daily
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;
