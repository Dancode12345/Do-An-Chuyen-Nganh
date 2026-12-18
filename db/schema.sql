-- Football tournament management system — schema v1 (PostgreSQL).
-- All IDs from legacy fixtures are scoped to their tournament.
CREATE TABLE IF NOT EXISTS tournaments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  season text NOT NULL,
  organizer text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  format text NOT NULL CHECK (format IN ('round_robin','group_knockout','knockout','double_round_robin')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','registration','in_progress','completed')),
  is_published boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  starts_on date,
  ends_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on)
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL CHECK (length(btrim(username)) >= 3),
  display_name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','btc')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_ci ON users (lower(username));

CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_sessions_user ON user_sessions(user_id);

CREATE TABLE IF NOT EXISTS tournament_memberships (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (tournament_id, user_id)
);

CREATE TABLE IF NOT EXISTS tournament_groups (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (length(btrim(code)) > 0),
  name text NOT NULL,
  PRIMARY KEY (tournament_id, code)
);

CREATE TABLE IF NOT EXISTS teams (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  short_name text NOT NULL CHECK (length(btrim(short_name)) > 0),
  logo text NOT NULL DEFAULT '/logodoi/BTT.jpg',
  color text NOT NULL DEFAULT '#17A964',
  group_code text,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','withdrawn','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tournament_id, id),
  UNIQUE (tournament_id, id, group_code),
  FOREIGN KEY (tournament_id, group_code) REFERENCES tournament_groups(tournament_id, code)
);
CREATE UNIQUE INDEX IF NOT EXISTS teams_short_name_ci ON teams(tournament_id, lower(short_name));

CREATE TABLE IF NOT EXISTS players (
  tournament_id text NOT NULL,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  team_id text NOT NULL,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  jersey_number integer NOT NULL CHECK (jersey_number BETWEEN 1 AND 99),
  position text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tournament_id, id),
  UNIQUE (tournament_id, team_id, id),
  UNIQUE (tournament_id, team_id, jersey_number),
  FOREIGN KEY (tournament_id, team_id) REFERENCES teams(tournament_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS matches (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  stage text NOT NULL CHECK (stage IN ('league','group','knockout')),
  group_code text,
  round_name text NOT NULL,
  leg integer NOT NULL DEFAULT 1 CHECK (leg IN (1,2)),
  home_team_id text NOT NULL,
  away_team_id text NOT NULL,
  kickoff timestamptz,
  venue text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','finished')),
  home_score integer CHECK (home_score >= 0),
  away_score integer CHECK (away_score >= 0),
  winner_team_id text,
  home_penalties integer CHECK (home_penalties >= 0),
  away_penalties integer CHECK (away_penalties >= 0),
  hot boolean NOT NULL DEFAULT false,
  star_name text,
  star_team text,
  star_image text,
  highlight_video text,
  highlight_poster text,
  needs_review boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tournament_id, id),
  FOREIGN KEY (tournament_id, home_team_id) REFERENCES teams(tournament_id,id),
  FOREIGN KEY (tournament_id, away_team_id) REFERENCES teams(tournament_id,id),
  FOREIGN KEY (tournament_id, winner_team_id) REFERENCES teams(tournament_id,id),
  FOREIGN KEY (tournament_id, home_team_id, group_code) REFERENCES teams(tournament_id,id,group_code),
  FOREIGN KEY (tournament_id, away_team_id, group_code) REFERENCES teams(tournament_id,id,group_code),
  CHECK (home_team_id <> away_team_id),
  CHECK ((stage = 'group' AND group_code IS NOT NULL) OR (stage <> 'group' AND group_code IS NULL)),
  CHECK ((status = 'scheduled' AND home_score IS NULL AND away_score IS NULL)
      OR (status IN ('live','finished') AND home_score IS NOT NULL AND away_score IS NOT NULL)),
  CHECK (
    (status <> 'finished' OR stage <> 'knockout') AND winner_team_id IS NULL AND home_penalties IS NULL AND away_penalties IS NULL
    OR
    (status = 'finished' AND stage = 'knockout' AND winner_team_id IS NOT NULL AND
      ((home_score > away_score AND winner_team_id = home_team_id AND home_penalties IS NULL AND away_penalties IS NULL)
       OR (away_score > home_score AND winner_team_id = away_team_id AND home_penalties IS NULL AND away_penalties IS NULL)
       OR (home_score = away_score AND home_penalties IS NOT NULL AND away_penalties IS NOT NULL AND
          ((home_penalties > away_penalties AND winner_team_id = home_team_id)
           OR (away_penalties > home_penalties AND winner_team_id = away_team_id)))))
  )
);
CREATE INDEX IF NOT EXISTS matches_kickoff ON matches(tournament_id, kickoff);
CREATE UNIQUE INDEX IF NOT EXISTS matches_unique_round_robin_pair ON matches
  (tournament_id, stage, LEAST(home_team_id, away_team_id), GREATEST(home_team_id, away_team_id), leg)
  WHERE stage IN ('group','league');

CREATE TABLE IF NOT EXISTS match_events (
  tournament_id text NOT NULL,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  match_id text NOT NULL,
  team_id text NOT NULL,
  player_id text,
  recorded_name text NOT NULL,
  jersey_number integer,
  minute integer CHECK (minute >= 0),
  event_kind text NOT NULL CHECK (event_kind IN ('goal','own_goal','assist','yellow','red')),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','legacy_demo')),
  source_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tournament_id,id),
  FOREIGN KEY (tournament_id,match_id) REFERENCES matches(tournament_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tournament_id,team_id) REFERENCES teams(tournament_id,id),
  FOREIGN KEY (tournament_id,team_id,player_id) REFERENCES players(tournament_id,team_id,id)
);
CREATE INDEX IF NOT EXISTS match_events_match ON match_events(tournament_id, match_id);

-- Validate that an event belongs to one of the two teams in its match.
CREATE OR REPLACE FUNCTION validate_match_event_team() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM matches m WHERE m.tournament_id = NEW.tournament_id AND m.id = NEW.match_id
      AND NEW.team_id IN (m.home_team_id, m.away_team_id)
  ) THEN
    RAISE EXCEPTION 'Event team is not a participant of the match';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS match_events_validate_team ON match_events;
CREATE TRIGGER match_events_validate_team BEFORE INSERT OR UPDATE ON match_events
FOR EACH ROW EXECUTE FUNCTION validate_match_event_team();

CREATE TABLE IF NOT EXISTS news (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  content text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'BTC',
  image_url text,
  video_url text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tournament_id,id)
);

CREATE TABLE IF NOT EXISTS regulations (
  tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  id text NOT NULL DEFAULT gen_random_uuid()::text,
  title text NOT NULL,
  content text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (tournament_id,id)
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tournament_id text REFERENCES tournaments(id) ON DELETE SET NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Persistent login throttling for both local and serverless environments.
CREATE TABLE IF NOT EXISTS auth_login_limits (
  key_hash text PRIMARY KEY,
  attempts integer NOT NULL CHECK(attempts > 0),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_login_limits_expiry ON auth_login_limits(expires_at);


-- Store the official champion only when a tournament is completed.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS champion_team_id text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='tournaments'::regclass AND conname='tournaments_champion_fk') THEN
    ALTER TABLE tournaments ADD CONSTRAINT tournaments_champion_fk FOREIGN KEY (id,champion_team_id) REFERENCES teams(tournament_id,id);
  END IF;
END;
$$;

-- Online registration is explicitly enabled by the organizer.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS registration_online boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS audit_registration_lookup ON audit_logs(tournament_id,created_at) WHERE action='roster.public_register';

CREATE TABLE IF NOT EXISTS tournament_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tournament_id text NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
 sha256 text NOT NULL CHECK(length(sha256)=64), image_bytes bytea NOT NULL CHECK(octet_length(image_bytes) BETWEEN 12 AND 184320),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(tournament_id,sha256)
);

-- Private registration contact data. Existing teams retain empty optional fields.
ALTER TABLE teams ADD COLUMN IF NOT EXISTS representative_name text NOT NULL DEFAULT '';
ALTER TABLE teams ADD COLUMN IF NOT EXISTS contact_phone text NOT NULL DEFAULT '';
ALTER TABLE teams ADD COLUMN IF NOT EXISTS contact_email text NOT NULL DEFAULT '';
ALTER TABLE teams ADD COLUMN IF NOT EXISTS affiliation text NOT NULL DEFAULT '';

-- Optional public player portraits and organizer-confirmed season awards.
ALTER TABLE players ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS season_awards jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Competition classification is independent of the bracket/league format.
-- Empty object preserves historical tournaments without guessing their category.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS competition_profile jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(competition_profile)='object');

-- Scoped staff roles. Existing accounts and historical results remain unchanged.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','btc','referee','coach'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS referee_assignments (
 tournament_id text NOT NULL, match_id text NOT NULL, user_id uuid NOT NULL,
 PRIMARY KEY(tournament_id,match_id),
 FOREIGN KEY(tournament_id,match_id) REFERENCES matches(tournament_id,id) ON DELETE CASCADE,
 FOREIGN KEY(tournament_id,user_id) REFERENCES tournament_memberships(tournament_id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS referee_assignments_user ON referee_assignments(user_id,tournament_id);
CREATE TABLE IF NOT EXISTS coach_assignments (
 tournament_id text NOT NULL, team_id text NOT NULL, user_id uuid NOT NULL,
 PRIMARY KEY(tournament_id,team_id),
 FOREIGN KEY(tournament_id,team_id) REFERENCES teams(tournament_id,id) ON DELETE CASCADE,
 FOREIGN KEY(tournament_id,user_id) REFERENCES tournament_memberships(tournament_id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS coach_assignments_user ON coach_assignments(user_id,tournament_id);
CREATE TABLE IF NOT EXISTS match_reports (
 tournament_id text NOT NULL, match_id text NOT NULL,
 submitted_by uuid NOT NULL REFERENCES users(id),
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
 status text NOT NULL CHECK(status IN ('pending','approved','rejected')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 needs_review boolean NOT NULL DEFAULT false,
 review_reason text NOT NULL DEFAULT '',
 reviewed_by uuid REFERENCES users(id),
 submitted_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz,
 PRIMARY KEY(tournament_id,match_id),
 FOREIGN KEY(tournament_id,match_id) REFERENCES matches(tournament_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS match_reports_status ON match_reports(tournament_id,status);
CREATE TABLE IF NOT EXISTS match_lineups (
 tournament_id text NOT NULL, match_id text NOT NULL, team_id text NOT NULL, player_id text NOT NULL,
 is_starter boolean NOT NULL,
 submitted_by uuid NOT NULL REFERENCES users(id),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tournament_id,match_id,team_id,player_id),
 FOREIGN KEY(tournament_id,match_id) REFERENCES matches(tournament_id,id) ON DELETE CASCADE,
 FOREIGN KEY(tournament_id,team_id,player_id) REFERENCES players(tournament_id,team_id,id) ON DELETE CASCADE
);

-- Existing tournaments retain the original 32-team registration ceiling.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS max_teams integer NOT NULL DEFAULT 32
  CHECK (max_teams BETWEEN 2 AND 32);
