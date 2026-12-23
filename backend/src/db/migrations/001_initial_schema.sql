CREATE TABLE users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  email_verified TIMESTAMPTZ,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT', 'ADMIN')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  college TEXT,
  grad_year INTEGER,
  level TEXT,
  preferred_language TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE companies (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  logo_url TEXT,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('PRODUCT', 'SERVICE', 'FINTECH', 'STARTUP')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  problem_count INTEGER NOT NULL DEFAULT 0,
  easy_count INTEGER NOT NULL DEFAULT 0,
  medium_count INTEGER NOT NULL DEFAULT 0,
  hard_count INTEGER NOT NULL DEFAULT 0,
  data_as_of TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX companies_type_idx ON companies(type);
CREATE INDEX companies_featured_idx ON companies(is_featured);

CREATE TABLE problems (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  canonical_key TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
  summary TEXT,
  description_md TEXT,
  constraints_md TEXT,
  examples JSONB,
  time_complexity TEXT,
  space_complexity TEXT,
  approach_md TEXT,
  brute_force_md TEXT,
  optimized_md TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEW', 'PUBLISHED')),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX problems_difficulty_status_idx ON problems(difficulty, status);
CREATE INDEX problems_published_idx ON problems(status, deleted_at);

CREATE TABLE topics (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES topics(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL DEFAULT 0,
  description TEXT
);

CREATE TABLE tags (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE company_problems (
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  frequency INTEGER NOT NULL DEFAULT 1 CHECK (frequency > 0),
  last_reported_at TIMESTAMPTZ,
  time_window TEXT,
  source_type TEXT,
  source_name TEXT,
  source_url TEXT,
  confidence TEXT NOT NULL DEFAULT 'LOW' CHECK (confidence IN ('HIGH', 'MEDIUM', 'LOW')),
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'COMMUNITY', 'EDITOR_VERIFIED')),
  last_verified_at TIMESTAMPTZ,
  notes TEXT,
  PRIMARY KEY (company_id, problem_id)
);

CREATE INDEX company_problems_frequency_idx ON company_problems(company_id, frequency DESC);
CREATE INDEX company_problems_problem_idx ON company_problems(problem_id);

CREATE TABLE problem_topics (
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  level_in_topic INTEGER NOT NULL DEFAULT 1 CHECK (level_in_topic BETWEEN 1 AND 5),
  PRIMARY KEY (problem_id, topic_id)
);

CREATE INDEX problem_topics_ladder_idx ON problem_topics(topic_id, level_in_topic);

CREATE TABLE problem_tags (
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE RESTRICT,
  PRIMARY KEY (problem_id, tag_id)
);

CREATE TABLE problem_resources (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('PRACTICE', 'ARTICLE', 'VIDEO', 'EDITORIAL', 'GITHUB', 'OTHER')),
  platform TEXT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  language TEXT,
  license TEXT,
  attribution TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_checked_at TIMESTAMPTZ,
  http_status INTEGER,
  fail_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE (problem_id, url)
);

CREATE INDEX problem_resources_checker_idx ON problem_resources(is_active, last_checked_at);

CREATE TABLE problem_solutions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  language TEXT NOT NULL,
  kind TEXT NOT NULL,
  code TEXT NOT NULL,
  explanation_md TEXT,
  license TEXT,
  UNIQUE (problem_id, language, kind)
);

CREATE TABLE problem_hints (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL,
  content_md TEXT NOT NULL,
  UNIQUE (problem_id, position)
);

CREATE TABLE user_problem_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK (status IN ('NOT_STARTED', 'ATTEMPTED', 'SOLVED', 'REVISIT')),
  first_attempted_at TIMESTAMPTZ,
  solved_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  time_spent_min INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_min >= 0),
  perceived_difficulty INTEGER CHECK (perceived_difficulty BETWEEN 1 AND 5),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  platform_used TEXT,
  PRIMARY KEY (user_id, problem_id),
  CHECK (solved_at IS NULL OR status = 'SOLVED')
);

CREATE INDEX user_progress_status_idx ON user_problem_progress(user_id, status);
CREATE INDEX user_progress_solved_idx ON user_problem_progress(user_id, solved_at DESC);

CREATE TABLE activity_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT REFERENCES problems(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX activity_events_user_date_idx ON activity_events(user_id, created_at);

CREATE TABLE daily_activities (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  solved_count INTEGER NOT NULL DEFAULT 0 CHECK (solved_count >= 0),
  attempted_count INTEGER NOT NULL DEFAULT 0 CHECK (attempted_count >= 0),
  minutes INTEGER NOT NULL DEFAULT 0 CHECK (minutes >= 0),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE bookmarks (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, problem_id)
);

CREATE TABLE problem_notes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  content_md TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, problem_id)
);

CREATE TABLE link_reports (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  resource_id TEXT NOT NULL REFERENCES problem_resources(id) ON DELETE CASCADE,
  reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  resolved_by TEXT
);

CREATE INDEX link_reports_status_idx ON link_reports(status);

CREATE TABLE import_batches (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  admin_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mode TEXT NOT NULL,
  summary_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  diff_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id);
