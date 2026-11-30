-- Seed : Comptes et données de démonstration

-- Note : Ce script insère des profils et enseignants de test
-- Si Supabase Auth est utilisé, créer les comptes via l'interface d'inscription avec :
-- Étudiant : etudiant.demo@exemple.com / MotDePasse123!
-- Enseignant : professeur.demo@exemple.com / MotDePasse123!

-- 1. Institutions de démonstration
insert into public.institutions (id, name, country, city)
values
  ('inst-1', 'Université Paris 1 Panthéon-Sorbonne', 'France', 'Paris'),
  ('inst-2', 'Sorbonne Université', 'France', 'Paris'),
  ('inst-3', 'Université de Montréal', 'Canada', 'Montréal'),
  ('inst-4', 'Université Cheikh Anta Diop', 'Sénégal', 'Dakar')
on conflict (name, country) do nothing;

-- 2. Enseignants initiaux
insert into public.teachers (id, full_name, status, is_demo)
values
  ('teach-1', 'Jean Dupont', 'unclaimed', false),
  ('teach-2', 'Marie Curie', 'verified', false)
on conflict (id) do nothing;

-- 3. Affiliations
insert into public.teacher_affiliations (id, teacher_id, institution_id, start_year)
values
  ('aff-1', 'teach-1', 'inst-1', 2021),
  ('aff-2', 'teach-2', 'inst-2', 2018)
on conflict (id) do nothing;

-- 4. Cours
insert into public.courses (id, teacher_id, institution_id, name, confirmed)
values
  ('course-1', 'teach-1', 'inst-1', 'Droit constitutionnel', false),
  ('course-2', 'teach-1', 'inst-1', 'Histoire des institutions', false),
  ('course-3', 'teach-2', 'inst-2', 'Physique générale', true)
on conflict (id) do nothing;
