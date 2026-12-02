// Creates the tables the magazine and YouTube video copies need. Safe to run more than once.
// Usage: node --env-file=.env.local scripts/db-setup.mjs
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

await sql`
  CREATE TABLE IF NOT EXISTS admin_users (
    id            SERIAL PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

await sql`
  CREATE TABLE IF NOT EXISTS magazine_images (
    id         SERIAL PRIMARY KEY,
    mime_type  TEXT NOT NULL,
    data       BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

await sql`
  CREATE TABLE IF NOT EXISTS magazine_articles (
    id          SERIAL PRIMARY KEY,
    title       TEXT NOT NULL DEFAULT '',
    author      TEXT NOT NULL DEFAULT '',
    body        TEXT NOT NULL DEFAULT '',
    image_id    INTEGER REFERENCES magazine_images(id) ON DELETE SET NULL,
    published   BOOLEAN NOT NULL DEFAULT true,
    created_by  INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS magazine_articles_published_idx ON magazine_articles (published, created_at DESC)`;

await sql`
  CREATE TABLE IF NOT EXISTS app_meta (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

// Copies of the YouTube channels: 'main' (Messages page) and 'youth' (reels).
await sql`
  CREATE TABLE IF NOT EXISTS youtube_videos (
    channel       TEXT NOT NULL,
    video_id      TEXT NOT NULL,
    title         TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    thumbnail_url TEXT NOT NULL DEFAULT '',
    published_at  TIMESTAMPTZ NOT NULL,
    duration      INTEGER NOT NULL DEFAULT 0,
    is_short      BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (channel, video_id)
  )`;
// Replaced by youtube_videos.
await sql`DROP TABLE IF EXISTS youth_reels`;
await sql`DELETE FROM app_meta WHERE key = 'youth_reels_synced_at'`;

console.log('Database tables are ready.');
