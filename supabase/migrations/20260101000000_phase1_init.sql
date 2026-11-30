-- Migration Phase 1 : Schéma complet, RLS, fonctions et triggers

-- 1. Types ENUM
create type user_role as enum ('student', 'teacher', 'admin');
create type teacher_status as enum ('unclaimed', 'pending', 'verified');
create type verif_type as enum ('student_enrollment', 'teacher_identity');
create type verif_status as enum ('pending', 'approved', 'rejected');

-- 2. Table profiles
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'student',
  full_name text not null,
  country text,
  created_at timestamptz default now()
);

-- 3. Table institutions
create table institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text,
  city text,
  created_by uuid references profiles(id) on delete set null,
  unique (name, country)
);

-- 4. Table teachers
create table teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  created_by uuid references profiles(id) on delete set null,
  claimed_by uuid references profiles(id) on delete set null,
  status teacher_status not null default 'unclaimed',
  is_demo boolean not null default false,
  created_at timestamptz default now()
);

-- 5. Table teacher_affiliations
create table teacher_affiliations (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references teachers(id) on delete cascade,
  institution_id uuid references institutions(id) on delete cascade,
  start_year int,
  end_year int,
  created_at timestamptz default now()
);

-- 6. Table courses
create table courses (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references teachers(id) on delete cascade,
  institution_id uuid references institutions(id) on delete cascade,
  name text not null,
  confirmed boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 7. Table verification_requests
create table verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  type verif_type not null,
  institution_id uuid references institutions(id) on delete set null,
  teacher_id uuid references teachers(id) on delete set null,
  file_path text not null,
  status verif_status not null default 'pending',
  admin_note text,
  reviewed_by uuid references profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz default now()
);

-- 8. Table reviews
create table reviews (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references teachers(id) on delete cascade,
  course_id uuid references courses(id) on delete cascade,
  author_id uuid references profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 20 and 1000),
  created_at timestamptz default now(),
  updated_at timestamptz,
  unique (author_id, course_id)
);

-- 9. Table d'événements pour le suivi minimal (Phase 4 anticipée)
create table events (
  id uuid primary key default gen_random_uuid(),
  visitor_id text,
  user_id uuid references profiles(id) on delete set null,
  event_name text not null,
  properties jsonb default '{}'::jsonb,
  page_url text,
  created_at timestamptz default now()
);

-- 10. Fonction utilitaire de vérification du rôle administrateur
create or replace function public.is_admin(user_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = user_id and role = 'admin'
  );
$$;

-- 11. Vue publique anonymisée des avis (S6 : avis sans l'identité de l'auteur)
create or replace view public.public_reviews as
select
  r.id,
  r.teacher_id,
  r.course_id,
  c.name as course_name,
  i.name as institution_name,
  r.rating,
  r.comment,
  r.created_at,
  r.updated_at,
  case
    when exists (
      select 1 from public.verification_requests vr
      where vr.user_id = r.author_id
        and vr.type = 'student_enrollment'
        and vr.status = 'approved'
        and vr.institution_id = c.institution_id
    ) and t.status = 'verified' and c.confirmed = true then 'verified'
    when exists (
      select 1 from public.verification_requests vr
      where vr.user_id = r.author_id
        and vr.type = 'student_enrollment'
        and vr.status = 'approved'
    ) then 'student_verified'
    else 'unverified'
  end as confidence_level
from public.reviews r
join public.courses c on c.id = r.course_id
left join public.institutions i on i.id = c.institution_id
join public.teachers t on t.id = r.teacher_id;

-- 12. Row Level Security (RLS)

alter table profiles enable row level security;
alter table institutions enable row level security;
alter table teachers enable row level security;
alter table teacher_affiliations enable row level security;
alter table courses enable row level security;
alter table verification_requests enable row level security;
alter table reviews enable row level security;
alter table events enable row level security;

-- Politiques pour profiles
create policy "Lecture publique des profils"
  on profiles for select
  using (true);

create policy "Insertion de son propre profil"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Mise a jour de son propre profil"
  on profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (role = (select p.role from profiles p where p.id = auth.uid()) or public.is_admin(auth.uid()))
  );

-- Politiques pour institutions
create policy "Lecture publique des institutions"
  on institutions for select
  using (true);

create policy "Insertion d'institution par utilisateur connecte"
  on institutions for insert
  to authenticated
  with check (auth.uid() = created_by);

-- Politiques pour teachers
create policy "Lecture publique des enseignants"
  on teachers for select
  using (true);

create policy "Creation d'enseignant par utilisateur connecte"
  on teachers for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Mise a jour d'enseignant par le titulaire ou admin"
  on teachers for update
  to authenticated
  using (auth.uid() = claimed_by or public.is_admin(auth.uid()))
  with check (auth.uid() = claimed_by or public.is_admin(auth.uid()));

-- Politiques pour teacher_affiliations
create policy "Lecture publique des affiliations"
  on teacher_affiliations for select
  using (true);

create policy "Insertion d'affiliation par enseignant ou admin"
  on teacher_affiliations for insert
  to authenticated
  with check (
    exists (
      select 1 from teachers t
      where t.id = teacher_affiliations.teacher_id
      and (t.claimed_by = auth.uid() or t.created_by = auth.uid() or public.is_admin(auth.uid()))
    )
  );

-- Politiques pour courses
create policy "Lecture publique des cours"
  on courses for select
  using (true);

create policy "Creation de cours par utilisateur connecte"
  on courses for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Mise a jour de cours par le titulaire ou admin"
  on courses for update
  to authenticated
  using (
    exists (
      select 1 from teachers t
      where t.id = courses.teacher_id
      and (t.claimed_by = auth.uid() or public.is_admin(auth.uid()))
    )
  );

-- Politiques pour verification_requests
create policy "Lecture de ses propres demandes ou par admin"
  on verification_requests for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "Creation de demande pour soi-meme"
  on verification_requests for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Mise a jour de demande par admin uniquement"
  on verification_requests for update
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Politiques pour reviews
create policy "Lecture des avis"
  on reviews for select
  using (true);

create policy "Insertion d'avis reservee aux etudiants"
  on reviews for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role = 'student'
    )
  );

create policy "Modification de son propre avis"
  on reviews for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create policy "Suppression de son propre avis"
  on reviews for delete
  to authenticated
  using (auth.uid() = author_id);

-- Politiques pour events
create policy "Insertion libre d'evenements"
  on events for insert
  with check (true);

create policy "Lecture des evenements par admin uniquement"
  on events for select
  to authenticated
  using (public.is_admin(auth.uid()));

-- 13. Trigger a la creation d'un utilisateur Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  desired_role text;
  final_role user_role;
  admin_email_configured text;
begin
  desired_role := coalesce(new.raw_user_meta_data->>'role', 'student');

  -- L'administrateur ne peut JAMAIS etre choisi a l'inscription.
  -- Seule l'adresse correspondant a ADMIN_EMAIL peut recevoir le role admin.
  if lower(new.email) = lower(coalesce(nullif(current_setting('app.admin_email', true), ''), 'admin@example.com')) then
    final_role := 'admin'::user_role;
  elsif desired_role = 'teacher' then
    final_role := 'teacher'::user_role;
  else
    final_role := 'student'::user_role;
  end if;

  insert into public.profiles (id, role, full_name, country)
  values (
    new.id,
    final_role,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'country'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    country = excluded.country;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 14. Configuration du Storage Supabase pour les documents de verification
insert into storage.buckets (id, name, public)
values ('verification-documents', 'verification-documents', false)
on conflict (id) do nothing;

create policy "Televersement de document dans son propre dossier"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Lecture de document par son proprietaire ou admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin(auth.uid())
    )
  );
