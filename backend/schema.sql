-- Flukeline's database (SQLite). db.py creates it on first start and fills the catalog
-- from catalog_seed.json, which tools/export_catalog.mjs writes from js/tour-data.js.
-- All prices are whole US cents. Dates are "YYYY-MM-DD", times "HH:MM".

PRAGMA foreign_keys = ON;

-- The catalog: what the company sells. Rebuilt from catalog_seed.json when that file changes.
CREATE TABLE IF NOT EXISTS spots (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  country   TEXT NOT NULL,
  position  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS species (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  position  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS practices (
  id        TEXT PRIMARY KEY,
  text      TEXT NOT NULL,
  position  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS badges (
  id            TEXT PRIMARY KEY,
  label         TEXT NOT NULL,
  min_practices INTEGER NOT NULL,
  position      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tours (
  id            TEXT PRIMARY KEY,
  position      INTEGER NOT NULL,
  name          TEXT NOT NULL,
  spot_id       TEXT NOT NULL REFERENCES spots(id),
  operator      TEXT NOT NULL,
  departs_from  TEXT NOT NULL,
  kind          TEXT NOT NULL,
  vessel        TEXT NOT NULL,
  minutes       INTEGER NOT NULL,
  places        INTEGER NOT NULL,
  adult_price   INTEGER NOT NULL,
  child_price   INTEGER NOT NULL,
  min_age       INTEGER NOT NULL,
  dogs_welcome  INTEGER NOT NULL,
  certification TEXT NOT NULL,
  access        TEXT NOT NULL,
  months        TEXT NOT NULL,   -- JSON list of month numbers, 1 is January
  days          TEXT NOT NULL,   -- JSON list of weekday numbers, 0 is Sunday
  times         TEXT NOT NULL,   -- JSON list of "HH:MM"
  highlights    TEXT NOT NULL    -- JSON list of short texts
);

CREATE TABLE IF NOT EXISTS tour_species (
  tour_id    TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  species_id TEXT NOT NULL REFERENCES species(id),
  position   INTEGER NOT NULL,
  PRIMARY KEY (tour_id, species_id)
);

CREATE TABLE IF NOT EXISTS tour_practices (
  tour_id     TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  practice_id TEXT NOT NULL REFERENCES practices(id),
  position    INTEGER NOT NULL,
  PRIMARY KEY (tour_id, practice_id)
);

-- Booking limits and the conservation fee, plus the catalog's version.
CREATE TABLE IF NOT EXISTS settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

-- The sample reservations the page also shows. Their trips are dated from today
-- (JSON with fromToday), so they always count against the next departures.
CREATE TABLE IF NOT EXISTS sample_reservations (
  code        TEXT PRIMARY KEY,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  trips       TEXT NOT NULL
);

-- Visitors' reservations. Never rebuilt: they stay until the file is deleted.
CREATE TABLE IF NOT EXISTS reservations (
  code         TEXT PRIMARY KEY,
  first_name   TEXT NOT NULL,
  last_name    TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT NOT NULL,
  notes        TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at   TEXT NOT NULL,
  cancelled_at TEXT
);

CREATE TABLE IF NOT EXISTS reservation_trips (
  code      TEXT NOT NULL REFERENCES reservations(code) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  tour_id   TEXT NOT NULL,
  date      TEXT NOT NULL,
  time      TEXT NOT NULL,
  adults    INTEGER NOT NULL,
  children  INTEGER NOT NULL,
  under4s   INTEGER NOT NULL,
  PRIMARY KEY (code, position)
);

CREATE INDEX IF NOT EXISTS reservation_trips_departure ON reservation_trips (tour_id, date, time);
