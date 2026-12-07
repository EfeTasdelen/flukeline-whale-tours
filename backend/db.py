"""Flukeline's SQLite database: the tour catalog and the visitors' reservations.

The file is backend/flukeline.db (or the path in FLUKELINE_DB). It is made on first use from
schema.sql, and the catalog is filled from catalog_seed.json, which tools/export_catalog.mjs
writes from js/tour-data.js. When that file changes, the catalog tables are rebuilt on the
next start; reservations are never touched by that.

Sample reservations (the ones the page also shows) are dated from today, like on the page,
so they always take places on the next departures. Only visitors' reservations are stored.
"""
from __future__ import annotations

import hashlib
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BACKEND = Path(__file__).resolve().parent
SCHEMA = BACKEND / "schema.sql"
SEED = BACKEND / "catalog_seed.json"


def db_path() -> Path:
    return Path(os.environ.get("FLUKELINE_DB") or BACKEND / "flukeline.db")


def today() -> str:
    """Today on this computer, as "YYYY-MM-DD" (the page uses the visitor's local date too)."""
    return date.today().isoformat()


@contextmanager
def connect():
    """A connection with the schema in place and the catalog up to date. Commits on success."""
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        conn.executescript(SCHEMA.read_text(encoding="utf-8"))
        seed_catalog(conn)
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# ---------------------------------------------------------------- catalog

def seed_catalog(conn: sqlite3.Connection) -> None:
    """Fill (or rebuild) the catalog tables when catalog_seed.json is new or has changed."""
    raw = SEED.read_bytes()
    version = hashlib.sha256(raw).hexdigest()[:16]
    row = conn.execute("SELECT value FROM settings WHERE key = 'catalog_version'").fetchone()
    if row and row["value"] == version:
        return
    data = json.loads(raw)
    conn.execute("BEGIN IMMEDIATE")
    for table in ("tour_species", "tour_practices", "tours", "badges", "practices", "species", "spots",
                  "sample_reservations"):
        conn.execute(f"DELETE FROM {table}")
    for pos, (sid, spot) in enumerate(data["spots"].items()):
        conn.execute("INSERT INTO spots VALUES (?, ?, ?, ?)", (sid, spot["name"], spot["country"], pos))
    for pos, (sid, name) in enumerate(data["species"].items()):
        conn.execute("INSERT INTO species VALUES (?, ?, ?)", (sid, name, pos))
    for pos, (pid, text) in enumerate(data["practices"].items()):
        conn.execute("INSERT INTO practices VALUES (?, ?, ?)", (pid, text, pos))
    for pos, badge in enumerate(data["badges"]):
        conn.execute("INSERT INTO badges VALUES (?, ?, ?, ?)", (badge["id"], badge["label"], badge["minPractices"], pos))
    for pos, t in enumerate(data["tours"]):
        conn.execute(
            "INSERT INTO tours VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (t["id"], pos, t["name"], t["spotId"], t["operator"], t["departsFrom"], t["kind"], t["vessel"],
             t["minutes"], t["places"], t["adultPrice"], t["childPrice"], t["minAge"], int(t["dogsWelcome"]),
             t["certification"], t["access"], json.dumps(t["months"]), json.dumps(t["days"]),
             json.dumps(t["times"]), json.dumps(t["highlights"])))
        for i, sp in enumerate(t["species"]):
            conn.execute("INSERT INTO tour_species VALUES (?, ?, ?)", (t["id"], sp, i))
        for i, pr in enumerate(t["practices"]):
            conn.execute("INSERT INTO tour_practices VALUES (?, ?, ?)", (t["id"], pr, i))
    for key, value in data["limits"].items():
        conn.execute("INSERT OR REPLACE INTO settings VALUES (?, ?)", (key, json.dumps(value)))
    for r in data["sampleReservations"]:
        conn.execute("INSERT INTO sample_reservations VALUES (?, ?, ?, ?)",
                     (r["code"], r["firstName"], r["lastName"], json.dumps(r["trips"])))
    conn.execute("INSERT OR REPLACE INTO settings VALUES ('catalog_version', ?)", (version,))
    conn.commit()


def tours(conn: sqlite3.Connection) -> list[dict]:
    """The tours, in the page's order and with the page's field names."""
    species: dict[str, list[str]] = {}
    for row in conn.execute("SELECT tour_id, species_id FROM tour_species ORDER BY tour_id, position"):
        species.setdefault(row["tour_id"], []).append(row["species_id"])
    practices: dict[str, list[str]] = {}
    for row in conn.execute("SELECT tour_id, practice_id FROM tour_practices ORDER BY tour_id, position"):
        practices.setdefault(row["tour_id"], []).append(row["practice_id"])
    result = []
    for t in conn.execute("SELECT * FROM tours ORDER BY position"):
        result.append({
            "id": t["id"], "name": t["name"], "spotId": t["spot_id"], "operator": t["operator"],
            "departsFrom": t["departs_from"], "kind": t["kind"], "vessel": t["vessel"], "minutes": t["minutes"],
            "months": json.loads(t["months"]), "days": json.loads(t["days"]), "times": json.loads(t["times"]),
            "places": t["places"], "adultPrice": t["adult_price"], "childPrice": t["child_price"],
            "minAge": t["min_age"], "dogsWelcome": bool(t["dogs_welcome"]),
            "species": species.get(t["id"], []), "practices": practices.get(t["id"], []),
            "certification": t["certification"], "highlights": json.loads(t["highlights"]), "access": t["access"],
        })
    return result


def catalog(conn: sqlite3.Connection) -> dict:
    """Everything js/tour-data.js holds, except the sample reservations."""
    limits = {row["key"]: json.loads(row["value"]) for row in conn.execute("SELECT * FROM settings")
              if row["key"] != "catalog_version"}
    return {
        "tours": tours(conn),
        "spots": {r["id"]: {"name": r["name"], "country": r["country"]}
                  for r in conn.execute("SELECT * FROM spots ORDER BY position")},
        "species": {r["id"]: r["name"] for r in conn.execute("SELECT * FROM species ORDER BY position")},
        "practices": {r["id"]: r["text"] for r in conn.execute("SELECT * FROM practices ORDER BY position")},
        "badges": [{"id": r["id"], "label": r["label"], "minPractices": r["min_practices"]}
                   for r in conn.execute("SELECT * FROM badges ORDER BY position")],
        "limits": limits,
    }


def limit(conn: sqlite3.Connection, key: str) -> int:
    return json.loads(conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()["value"])


# ---------------------------------------------------------------- dates, as js/calendar.js does them

def runs_on(tour: dict, iso: str) -> bool:
    d = date.fromisoformat(iso)
    js_day = (d.weekday() + 1) % 7   # JavaScript's getUTCDay: 0 is Sunday
    return js_day in tour["days"] and d.month in tour["months"]


def first_run(tour: dict, start: str) -> str | None:
    d = date.fromisoformat(start)
    for offset in range(366):
        iso = (d + timedelta(days=offset)).isoformat()
        if runs_on(tour, iso):
            return iso
    return None


# ---------------------------------------------------------------- places

def sample_trips(conn: sqlite3.Connection) -> list[dict]:
    """The sample reservations' trips, dated from today as the page dates them."""
    by_id = {t["id"]: t for t in tours(conn)}
    start = date.fromisoformat(today())
    trips = []
    for row in conn.execute("SELECT * FROM sample_reservations"):
        for seed in json.loads(row["trips"]):
            tour = by_id.get(seed["tourId"])
            if not tour:
                continue
            when = first_run(tour, (start + timedelta(days=seed["fromToday"])).isoformat())
            trips.append({"code": row["code"], "tourId": seed["tourId"], "date": when, "time": seed["time"],
                          "adults": seed["adults"], "children": seed["children"]})
    return trips


def stored_places(conn: sqlite3.Connection) -> list[dict]:
    """Places taken by stored, confirmed reservations on departures from today on. No names."""
    rows = conn.execute(
        "SELECT t.tour_id, t.date, t.time, SUM(t.adults + t.children) AS taken "
        "FROM reservation_trips t JOIN reservations r ON r.code = t.code "
        "WHERE r.status = 'confirmed' AND t.date >= ? GROUP BY t.tour_id, t.date, t.time "
        "ORDER BY t.date, t.time, t.tour_id", (today(),))
    return [{"tourId": r["tour_id"], "date": r["date"], "time": r["time"], "taken": r["taken"]} for r in rows]


def places_taken(conn: sqlite3.Connection, tour_id: str, when: str, time: str) -> int:
    """All places taken on one departure: stored reservations plus the samples."""
    stored = conn.execute(
        "SELECT COALESCE(SUM(t.adults + t.children), 0) AS taken FROM reservation_trips t "
        "JOIN reservations r ON r.code = t.code WHERE r.status = 'confirmed' "
        "AND t.tour_id = ? AND t.date = ? AND t.time = ?", (tour_id, when, time)).fetchone()["taken"]
    samples = sum(s["adults"] + s["children"] for s in sample_trips(conn)
                  if s["tourId"] == tour_id and s["date"] == when and s["time"] == time)
    return stored + samples


# ---------------------------------------------------------------- reservations

def code_in_use(conn: sqlite3.Connection, code: str) -> bool:
    return bool(conn.execute("SELECT 1 FROM reservations WHERE code = ? UNION "
                             "SELECT 1 FROM sample_reservations WHERE code = ?", (code, code)).fetchone())


def insert_reservation(conn: sqlite3.Connection, code: str, contact: dict, trips: list[dict]) -> None:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    conn.execute("INSERT INTO reservations (code, first_name, last_name, email, phone, notes, status, created_at) "
                 "VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?)",
                 (code, contact["firstName"], contact["lastName"], contact["email"], contact["phone"],
                  contact["notes"], now))
    for pos, t in enumerate(trips):
        conn.execute("INSERT INTO reservation_trips VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                     (code, pos, t["tourId"], t["date"], t["time"], t["adults"], t["children"], t["under4s"]))


def find_reservation(conn: sqlite3.Connection, code: str, last_name: str) -> dict | None:
    """A stored reservation by code and last name, both in any letter case."""
    row = conn.execute("SELECT * FROM reservations WHERE code = ? AND lower(last_name) = ?",
                       (code.strip().upper(), last_name.strip().lower())).fetchone()
    if not row:
        return None
    trips = [{"tourId": t["tour_id"], "date": t["date"], "time": t["time"], "adults": t["adults"],
              "children": t["children"], "under4s": t["under4s"]}
             for t in conn.execute("SELECT * FROM reservation_trips WHERE code = ? ORDER BY position", (row["code"],))]
    return {
        "code": row["code"], "status": row["status"],
        "contact": {"firstName": row["first_name"], "lastName": row["last_name"], "email": row["email"],
                    "phone": row["phone"], "notes": row["notes"]},
        "trips": trips, "createdAt": row["created_at"],
    }


def set_cancelled(conn: sqlite3.Connection, code: str) -> None:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    conn.execute("UPDATE reservations SET status = 'cancelled', cancelled_at = ? WHERE code = ?", (now, code))
