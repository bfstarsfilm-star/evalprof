-- Migration: Seed IPERMIC Teachers, Courses and Filieres
-- Idempotent script for Supabase

-- 1. Add code and filiere_code columns to courses if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'courses' AND column_name = 'code'
  ) THEN
    ALTER TABLE courses ADD COLUMN code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'courses' AND column_name = 'filiere_code'
  ) THEN
    ALTER TABLE courses ADD COLUMN filiere_code text;
  END IF;
END $$;

-- 2. Create filieres table if not exists
CREATE TABLE IF NOT EXISTS filieres (
  code text PRIMARY KEY,
  label text NOT NULL
);

-- 3. Insert IPERMIC institution
INSERT INTO institutions (id, name, country, city, created_by)
VALUES (
  'inst-ipermic',
  'Institut Panafricain d’Études et de Recherche sur les Médias, l’Information et la Communication (IPERMIC)',
  'Burkina Faso',
  'Ouagadougou',
  NULL
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  country = EXCLUDED.country,
  city = EXCLUDED.city;

-- 4. Seed Filieres (derived from module codes)
INSERT INTO filieres (code, label) VALUES
  ('NUM', 'NUM'),
  ('PHO', 'PHO'),
  ('CMO', 'CMO'),
  ('MKT', 'MKT'),
  ('MGT', 'MGT'),
  ('CPD', 'CPD'),
  ('CJO', 'CJO'),
  ('MTH', 'MTH'),
  ('ROP', 'ROP')
ON CONFLICT (code) DO NOTHING;

-- 5. Seed 17 Teachers (is_demo = false, status = 'unclaimed', created_by = NULL)
INSERT INTO teachers (id, full_name, created_by, claimed_by, status, is_demo, created_at) VALUES
  ('ipermic-t1', 'Dr KONSIMBO', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t2', 'M. Moussa Sawadogo', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t3', 'M. BOUKARE', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t4', 'Pr GOUBA F.', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t5', 'Dr N’DO', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t6', 'M. BAYALA', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t7', 'Dr BATCHO', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t8', 'Dr BOUGAIRE', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t9', 'Dr KAOUANE', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t10', 'M. DIPAMA', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t11', 'Dr KABORE Lacina', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t12', 'Dr ZIO', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t13', 'M. GANAME Moctar', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t14', 'Dr ZOUNGRANA Guy', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t15', 'Pr BALIMA', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t16', 'Dr OUATTARA Siaka', NULL, NULL, 'unclaimed', false, NOW()),
  ('ipermic-t17', 'Dr Emile BAZYOMO', NULL, NULL, 'unclaimed', false, NOW())
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  is_demo = false,
  status = 'unclaimed';

-- 6. Seed Affiliations
INSERT INTO teacher_affiliations (id, teacher_id, institution_id, start_year, end_year, created_at) VALUES
  ('ipermic-aff-1', 'ipermic-t1', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-2', 'ipermic-t2', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-3', 'ipermic-t3', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-4', 'ipermic-t4', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-5', 'ipermic-t5', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-6', 'ipermic-t6', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-7', 'ipermic-t7', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-8', 'ipermic-t8', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-9', 'ipermic-t9', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-10', 'ipermic-t10', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-11', 'ipermic-t11', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-12', 'ipermic-t12', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-13', 'ipermic-t13', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-14', 'ipermic-t14', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-15', 'ipermic-t15', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-16', 'ipermic-t16', 'inst-ipermic', NULL, NULL, NOW()),
  ('ipermic-aff-17', 'ipermic-t17', 'inst-ipermic', NULL, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- 7. Seed 20 Courses
INSERT INTO courses (id, teacher_id, institution_id, name, code, filiere_code, confirmed, created_by, created_at) VALUES
  ('ipermic-c-1', 'ipermic-t1', 'inst-ipermic', 'Journalisme numérique', '1NUM16', 'NUM', false, NULL, NOW()),
  ('ipermic-c-2', 'ipermic-t2', 'inst-ipermic', 'Photojournalisme', '2PHO16', 'PHO', false, NULL, NOW()),
  ('ipermic-c-3', 'ipermic-t3', 'inst-ipermic', 'Journalisme reporter d’images', '3NUM16', 'NUM', false, NULL, NOW()),
  ('ipermic-c-4', 'ipermic-t4', 'inst-ipermic', 'Relations presses', '2CMO14', 'CMO', false, NULL, NOW()),
  ('ipermic-c-5', 'ipermic-t5', 'inst-ipermic', 'Stratégie marketing', '1MKT17', 'MKT', false, NULL, NOW()),
  ('ipermic-c-6', 'ipermic-t6', 'inst-ipermic', 'Management des agences de communication', '1MGT16', 'MGT', false, NULL, NOW()),
  ('ipermic-c-7', 'ipermic-t7', 'inst-ipermic', 'Plan de communication', '2CMO15', 'CMO', false, NULL, NOW()),
  ('ipermic-c-8', 'ipermic-t8', 'inst-ipermic', 'Stratégies et plan de communication', '2CPD12', 'CPD', false, NULL, NOW()),
  ('ipermic-c-9', 'ipermic-t9', 'inst-ipermic', 'Analyse des produits CPD', '2CPD13', 'CPD', false, NULL, NOW()),
  ('ipermic-c-10', 'ipermic-t10', 'inst-ipermic', 'Pratiques de communication numérique', '2NUM12', 'NUM', false, NULL, NOW()),
  ('ipermic-c-11', 'ipermic-t11', 'inst-ipermic', 'Médias et publics', '2CJO15', 'CJO', false, NULL, NOW()),
  ('ipermic-c-12', 'ipermic-t11', 'inst-ipermic', 'Aspects juridiques et déontologiques de l’information et de la communication', '3CJO15', 'CJO', false, NULL, NOW()),
  ('ipermic-c-13', 'ipermic-t12', 'inst-ipermic', 'Statistiques descriptives', '2MTH11', 'MTH', false, NULL, NOW()),
  ('ipermic-c-14', 'ipermic-t13', 'inst-ipermic', 'Gestion des ressources humaines', '1MGT11', 'MGT', false, NULL, NOW()),
  ('ipermic-c-15', 'ipermic-t14', 'inst-ipermic', 'Gestion de projets', '2MGT11', 'MGT', false, NULL, NOW()),
  ('ipermic-c-16', 'ipermic-t15', 'inst-ipermic', 'Socio-économie des médias', '1CJO15', 'CJO', false, NULL, NOW()),
  ('ipermic-c-17', 'ipermic-t16', 'inst-ipermic', 'Techniques d’enquêtes', '1ROP11', 'ROP', false, NULL, NOW()),
  ('ipermic-c-18', 'ipermic-t17', 'inst-ipermic', 'Communication des organisations', NULL, NULL, false, NULL, NOW()),
  ('ipermic-c-19', 'ipermic-t17', 'inst-ipermic', 'Éducation aux médias et à l’information', NULL, NULL, false, NULL, NOW()),
  ('ipermic-c-20', 'ipermic-t17', 'inst-ipermic', 'Communication interne et externe des organisations', NULL, NULL, false, NULL, NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  filiere_code = EXCLUDED.filiere_code;
