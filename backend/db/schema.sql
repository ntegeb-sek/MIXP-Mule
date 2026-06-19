-- ============================================================
-- MULE CRM Database Schema
-- MIXP Uganda Lead Engine
-- ============================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- USERS (Admins, Experts, Freelancers)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role        TEXT NOT NULL CHECK(role IN ('admin', 'expert', 'freelancer')),
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------
-- CLINICS (Lead Profiles)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clinics (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  clinic_name           TEXT NOT NULL,
  branch_label          TEXT,                          -- e.g. "Kololo Branch", "Ntinda Branch"
  branch_group          TEXT,                          -- e.g. "Jubilee Dental Clinic"
  decision_maker_name   TEXT,
  decision_maker_title  TEXT DEFAULT 'Clinical Director',
  phone_primary         TEXT,
  phone_secondary       TEXT,
  email                 TEXT,
  website               TEXT,
  social_instagram      TEXT,
  social_facebook       TEXT,
  social_tiktok         TEXT,
  imaging_setup         TEXT DEFAULT 'Unknown' CHECK(imaging_setup IN (
                          'OPG', 'Digital X-Ray', '3D CBCT', 'OPG + Digital X-Ray',
                          '3D CBCT + OPG', 'Digital X-Ray + OPG', 'Multiple', 'None', 'Unknown'
                        )),
  region                TEXT NOT NULL DEFAULT 'Kampala',
  location_address      TEXT,
  clinic_tier           TEXT DEFAULT 'Mid' CHECK(clinic_tier IN ('Top', 'Mid', 'Regional', 'Hospital')),
  pipeline_status       TEXT NOT NULL DEFAULT 'Discovered' CHECK(pipeline_status IN (
                          'Discovered', 'Socially Engaged', 'In Cold Outreach',
                          'Ready for Expert', 'Pitch Scheduled', 'Closed / Onboarding'
                        )),
  partner_brand         TEXT NOT NULL DEFAULT 'MIXP powered by MediCloudOne',
  assigned_freelancer_id INTEGER REFERENCES users(id),
  google_meet_link      TEXT,
  proposal_doc_link     TEXT,
  pitch_scheduled_at    TEXT,
  notes                 TEXT,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------
-- CALL LOGS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS call_logs (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  clinic_id       INTEGER NOT NULL REFERENCES clinics(id),
  freelancer_id   INTEGER NOT NULL REFERENCES users(id),
  call_disposition TEXT NOT NULL CHECK(call_disposition IN (
                    'No Answer', 'Left Message', 'Not Interested',
                    'Follow-up Needed', 'Ready for Expert'
                  )),
  notes           TEXT,
  call_date       TEXT NOT NULL DEFAULT (date('now')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------
-- SOCIAL MEDIA CHECKLISTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS social_checklists (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  clinic_id           INTEGER NOT NULL REFERENCES clinics(id),
  freelancer_id       INTEGER NOT NULL REFERENCES users(id),
  liked_commented     INTEGER NOT NULL DEFAULT 0,
  shared_content      INTEGER NOT NULL DEFAULT 0,
  dm_sent             INTEGER NOT NULL DEFAULT 0,
  completed_date      TEXT,
  batch_date          TEXT NOT NULL DEFAULT (date('now')),
  notes               TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(clinic_id, batch_date)
);

-- ------------------------------------------------------------
-- PIPELINE EVENTS (audit trail of status changes)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pipeline_events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  clinic_id     INTEGER NOT NULL REFERENCES clinics(id),
  changed_by    INTEGER NOT NULL REFERENCES users(id),
  from_status   TEXT,
  to_status     TEXT NOT NULL,
  notes         TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------
-- INDEXES
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_clinics_status   ON clinics(pipeline_status);
CREATE INDEX IF NOT EXISTS idx_clinics_freelancer ON clinics(assigned_freelancer_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_clinic  ON call_logs(clinic_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_date    ON call_logs(call_date);
CREATE INDEX IF NOT EXISTS idx_social_clinic     ON social_checklists(clinic_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_clinic   ON pipeline_events(clinic_id);
