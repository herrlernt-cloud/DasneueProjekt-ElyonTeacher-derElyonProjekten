-- Teachers registry and student recommendations for the teacher portal

create table if not exists public.teachers (
  teacher_id text primary key,
  password text not null,
  full_name text not null,
  subject_theme text not null references public.subjects (theme) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_recommendations (
  admission_id bigint not null,
  subject_theme text not null references public.subjects (theme) on delete cascade,
  recommendation text not null default '',
  updated_at timestamptz not null default now(),
  primary key (admission_id, subject_theme)
);

alter table public.teachers enable row level security;
alter table public.student_recommendations enable row level security;

create policy teachers_service on public.teachers for all using (true) with check (true);
create policy student_recommendations_service on public.student_recommendations
  for all using (true) with check (true);

-- Seed demo teachers (password: elyon2025). Course codes match subjects.code.
insert into public.teachers (teacher_id, password, full_name, subject_theme)
values
  ('ENG-T01', 'elyon2025', 'Mr. Zena Negash', 'english'),
  ('MTH-T01', 'elyon2025', 'Mr. Samuel Okafor', 'math'),
  ('ICT-T01', 'elyon2025', 'Mr. Daniel Adewale', 'ict'),
  ('PHY-T01', 'elyon2025', 'Dr. Halima Bello', 'physics'),
  ('BIO-T01', 'elyon2025', 'Mrs. Chinwe Obi', 'biology'),
  ('CHM-T01', 'elyon2025', 'Dr. Tunde Akinola', 'chemistry'),
  ('AGR-T01', 'elyon2025', 'Mr. Emeka Nwosu', 'agriculture'),
  ('GEO-T01', 'elyon2025', 'Mrs. Lara Ojo', 'geography'),
  ('ECO-T01', 'elyon2025', 'Mrs. Chiamaka Eze', 'economics'),
  ('HIS-T01', 'elyon2025', 'Mr. Ibrahim Sule', 'history')
on conflict (teacher_id) do update set
  password = excluded.password,
  full_name = excluded.full_name,
  subject_theme = excluded.subject_theme;

create or replace function public.teacher_login(p_teacher_id text, p_password text)
returns table (
  teacher_id text,
  name text,
  subject_theme text,
  subject_title text,
  course_code text
)
language sql
stable
security definer
set search_path to public
as $$
  select
    t.teacher_id,
    t.full_name as name,
    t.subject_theme,
    s.title as subject_title,
    s.code as course_code
  from public.teachers t
  join public.subjects s on s.theme = t.subject_theme
  where upper(trim(t.teacher_id)) = upper(trim(p_teacher_id))
    and t.password = p_password
    and t.is_active = true
  limit 1;
$$;

create or replace function public.teacher_verify_course_code(
  p_teacher_id text,
  p_course_code text
)
returns boolean
language sql
stable
security definer
set search_path to public
as $$
  select exists (
    select 1
    from public.teachers t
    join public.subjects s on s.theme = t.subject_theme
    where upper(trim(t.teacher_id)) = upper(trim(p_teacher_id))
      and upper(replace(trim(s.code), ' ', '')) = upper(replace(trim(p_course_code), ' ', ''))
  );
$$;

create or replace function public.teacher_get_recommendations(
  p_subject_theme text,
  p_section text default null
)
returns table (
  admission_id bigint,
  full_name text,
  section text,
  recommendation text
)
language sql
stable
security definer
set search_path to public
as $$
  select
    s.admission_id,
    s.full_name,
    coalesce(nullif(trim(s.section), ''), '—') as section,
    coalesce(r.recommendation, '') as recommendation
  from public."Students_1" s
  left join public.student_recommendations r
    on r.admission_id = s.admission_id
   and r.subject_theme = p_subject_theme
  where s.admission_id is not null
    and (
      p_section is null
      or upper(left(trim(coalesce(s.section, '')), 1)) = upper(left(trim(p_section), 1))
    )
  order by s.full_name;
$$;

create or replace function public.teacher_save_recommendation(
  p_admission_id bigint,
  p_subject_theme text,
  p_recommendation text
)
returns void
language plpgsql
security definer
set search_path to public
as $$
begin
  insert into public.student_recommendations (admission_id, subject_theme, recommendation, updated_at)
  values (p_admission_id, p_subject_theme, coalesce(p_recommendation, ''), now())
  on conflict (admission_id, subject_theme)
  do update set
    recommendation = excluded.recommendation,
    updated_at = now();
end;
$$;

grant execute on function public.teacher_login(text, text) to anon, authenticated, service_role;
grant execute on function public.teacher_verify_course_code(text, text) to anon, authenticated, service_role;
grant execute on function public.teacher_get_recommendations(text, text) to anon, authenticated, service_role;
grant execute on function public.teacher_save_recommendation(bigint, text, text) to anon, authenticated, service_role;
