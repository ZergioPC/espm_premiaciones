CREATE TABLE people (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  photo_url TEXT,
  regular_appearances INTEGER NOT NULL DEFAULT 0,
  star_appearances INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tierlists (
  id TEXT PRIMARY KEY,
  voter_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE tierlist_entries (
  tierlist_id TEXT NOT NULL REFERENCES tierlists(id) ON DELETE CASCADE,
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('S', 'A', 'B', 'C', 'D')),
  PRIMARY KEY (tierlist_id, person_id)
);

CREATE INDEX idx_tierlist_entries_person ON tierlist_entries(person_id);

CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  voter_id TEXT NOT NULL,
  name TEXT NOT NULL,
  top TEXT NOT NULL REFERENCES people(id),
  jg TEXT NOT NULL REFERENCES people(id),
  mid TEXT NOT NULL REFERENCES people(id),
  adc TEXT NOT NULL REFERENCES people(id),
  support TEXT NOT NULL REFERENCES people(id),
  head_coach TEXT NOT NULL REFERENCES people(id),
  assistant_coach TEXT REFERENCES people(id),
  created_at TEXT NOT NULL
);

CREATE INDEX idx_teams_voter ON teams(voter_id);

CREATE TABLE votes (
  id TEXT PRIMARY KEY,
  voter_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('person', 'team')),
  target_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (voter_id, target_type, target_id)
);

CREATE INDEX idx_votes_target ON votes(target_type, target_id);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);
