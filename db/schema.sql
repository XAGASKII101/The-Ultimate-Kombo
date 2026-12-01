-- =============================================================================
-- KOMBO (Ultimate Kombo / Obi Kevin Nduka) — Production PostgreSQL Schema
-- Smart Collection Folders + 1-Click Video-to-Article Pipeline
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Smart Collection Folders (Clubs, Countries, Competitions)
CREATE TYPE folder_category AS ENUM ('clubs', 'countries', 'competitions');

CREATE TABLE folders (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  short_code  TEXT NOT NULL,
  category    folder_category NOT NULL,
  badge       TEXT NOT NULL,
  accent_hex  TEXT NOT NULL DEFAULT '#C8FF2E',
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_folders_category ON folders (category, sort_order);

-- 2. Matchday Reactions (YouTube Video Archive)
CREATE TABLE reactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  summary         TEXT NOT NULL,
  youtube_url     TEXT NOT NULL,
  youtube_id      TEXT NOT NULL,
  thumbnail_url   TEXT NOT NULL,
  duration_label  TEXT NOT NULL DEFAULT '04:15',
  match_label     TEXT NOT NULL,
  is_featured     BOOLEAN NOT NULL DEFAULT false,
  hero_slot       SMALLINT CHECK (hero_slot IN (1, 2, 3)),
  published_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reactions_published ON reactions (published_at DESC);

-- 3. Many-to-Many Junction: Reactions <-> Smart Collection Folders
CREATE TABLE reaction_folders (
  reaction_id UUID NOT NULL REFERENCES reactions(id) ON DELETE CASCADE,
  folder_id   UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  PRIMARY KEY (reaction_id, folder_id)
);

CREATE INDEX idx_reaction_folders_folder ON reaction_folders (folder_id);

-- 4. Polished Articles (1-to-1 / Linked to a Reaction Video)
CREATE TABLE articles (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           TEXT UNIQUE NOT NULL,
  reaction_id    UUID REFERENCES reactions(id) ON DELETE SET NULL,
  headline       TEXT NOT NULL,
  excerpt        TEXT NOT NULL,
  body_markdown  TEXT NOT NULL,
  raw_transcript TEXT,
  author_name    TEXT NOT NULL DEFAULT 'Kombo Editorial Desk',
  read_minutes   INT NOT NULL DEFAULT 3,
  seo_keywords   TEXT[] NOT NULL DEFAULT '{}',
  published_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_articles_published ON articles (published_at DESC);
CREATE INDEX idx_articles_reaction ON articles (reaction_id);

-- 5. Daily Match Picks & Community Drops (/picks — 24h auto-expiry or custom longshot duration)
CREATE TYPE pick_status AS ENUM ('LIVE', 'PENDING', 'WON', 'LOST', 'UPDATE');

CREATE TABLE picks (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_type      TEXT NOT NULL DEFAULT 'pick' CHECK (post_type IN ('pick', 'community')),
  fixture        TEXT NOT NULL,
  competition    TEXT NOT NULL,
  market_pick    TEXT NOT NULL,
  odds           TEXT NOT NULL,
  confidence     INT NOT NULL CHECK (confidence BETWEEN 1 AND 100),
  analysis       TEXT NOT NULL,
  kickoff_text   TEXT NOT NULL,
  link_url       TEXT,
  link_label     TEXT,
  image_url      TEXT,
  duration_hours INT NOT NULL DEFAULT 24,
  expires_at     TIMESTAMPTZ,
  is_longshot    BOOLEAN NOT NULL DEFAULT false,
  status         pick_status NOT NULL DEFAULT 'PENDING',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_picks_created ON picks (created_at DESC);

-- 6. All Access (Stadiums, Players & Celebrities)
CREATE TYPE access_category AS ENUM ('stadiums', 'players', 'celebrities');

CREATE TABLE all_access_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  caption       TEXT NOT NULL,
  category      access_category NOT NULL,
  location      TEXT NOT NULL,
  event_date    TEXT NOT NULL,
  media_type    TEXT NOT NULL CHECK (media_type IN ('photo', 'video')),
  image_url     TEXT NOT NULL,
  youtube_url   TEXT,
  youtube_id    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. The Podcast (Long-Form Banter & Guest Appearances)
CREATE TYPE podcast_topic AS ENUM ('manager-sackings', 'transfers', 'guest-appearance', 'football-drama');

CREATE TABLE podcast_episodes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_number INT NOT NULL,
  title          TEXT NOT NULL,
  description    TEXT NOT NULL,
  topic          podcast_topic NOT NULL,
  guest_name     TEXT,
  duration_label TEXT NOT NULL,
  youtube_url    TEXT NOT NULL,
  youtube_id     TEXT NOT NULL,
  thumbnail_url  TEXT NOT NULL,
  highlights     TEXT[] NOT NULL DEFAULT '{}',
  published_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Brand Booking & Partnership Inquiries (/about -> /admin)
CREATE TABLE booking_inquiries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name   TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email        TEXT NOT NULL,
  campaign     TEXT NOT NULL,
  budget_range TEXT NOT NULL,
  message      TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
