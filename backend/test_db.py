"""Tests for the database and the data API. Each test uses its own empty database file.
Run from the repository root: .venv\\Scripts\\python -m pytest backend -q
"""
import importlib
import json
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from backend import db

SEED = json.loads(db.SEED.read_text(encoding="utf-8"))


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("FLUKELINE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("GROQ_API_KEY", "")
    from backend import app as app_module
    importlib.reload(app_module)
    return TestClient(app_module.app)


def tour(tour_id):
    return next(t for t in SEED["tours"] if t["id"] == tour_id)


def running_day(tour_id, after_days=30):
    start = (date.fromisoformat(db.today()) + timedelta(days=after_days)).isoformat()
    return db.first_run(tour(tour_id), start)


def booking(code="FL-TEST", last="Ng", tour_id="stellwagen-naturalist", adults=2, children=0, when=None, time=None):
    return {
        "code": code,
        "contact": {"firstName": "Kai", "lastName": last, "email": "kai@example.com", "phone": "555 0100", "notes": ""},
        "trips": [{"tourId": tour_id, "date": when or running_day(tour_id), "time": time or tour(tour_id)["times"][0],
                   "adults": adults, "children": children, "under4s": 0}],
    }


def test_catalog_matches_the_page_data(client):
    data = client.get("/api/catalog").json()
    assert data["tours"] == SEED["tours"]
    assert data["spots"] == SEED["spots"]
    assert data["badges"] == SEED["badges"]
    assert data["limits"] == SEED["limits"]
    assert "sampleReservations" not in data


def test_reservation_is_stored_and_found_again(client):
    r = client.post("/api/reservations", json=booking())
    assert r.status_code == 201
    found = client.post("/api/reservations/lookup", json={"code": "fl-test", "lastName": "NG"}).json()["reservation"]
    assert found["status"] == "confirmed"
    assert found["contact"]["email"] == "kai@example.com"
    assert found["trips"][0]["adults"] == 2
    places = client.get("/api/places").json()["places"]
    assert places == [{"tourId": "stellwagen-naturalist", "date": found["trips"][0]["date"],
                       "time": found["trips"][0]["time"], "taken": 2}]
    assert "Kai" not in json.dumps(places)


def test_reservation_survives_a_restart(client, monkeypatch):
    client.post("/api/reservations", json=booking())
    from backend import app as app_module
    importlib.reload(app_module)
    again = TestClient(app_module.app)
    assert again.post("/api/reservations/lookup", json={"code": "FL-TEST", "lastName": "Ng"}).status_code == 200


def test_wrong_last_name_or_code_is_not_found(client):
    client.post("/api/reservations", json=booking())
    r = client.post("/api/reservations/lookup", json={"code": "FL-TEST", "lastName": "Other"})
    assert r.status_code == 404
    assert "couldn't find" in r.json()["detail"]["errors"]["code"]


def test_full_departure_is_refused(client):
    t = tour("husavik-schooner")
    when = running_day("husavik-schooner", 60)
    codes = ["FL-AAAA", "FL-BBBB", "FL-CCCC", "FL-DDDD", "FL-EEEE", "FL-FFFF", "FL-GGGG", "FL-HHHH"]
    booked = 0
    for code in codes:
        if booked + 8 > t["places"]:
            break
        assert client.post("/api/reservations", json=booking(code, tour_id=t["id"], adults=8, when=when)).status_code == 201
        booked += 8
    left = t["places"] - booked
    r = client.post("/api/reservations", json=booking("FL-ZZZZ", tour_id=t["id"], adults=left + 1, when=when))
    assert r.status_code == 409
    assert "places left" in r.json()["detail"]["errors"]["basket"]


def test_samples_count_against_places(client):
    # Tomorrow's 9 am Monterey biologist trip is full of sample reservations, as on the page.
    when = db.first_run(tour("monterey-biologist"), (date.fromisoformat(db.today()) + timedelta(days=1)).isoformat())
    with db.connect() as conn:
        assert db.places_taken(conn, "monterey-biologist", when, "09:00") >= 28


def test_bad_trips_are_refused(client):
    unknown = booking()
    unknown["trips"][0]["tourId"] = "no-such-tour"
    assert client.post("/api/reservations", json=unknown).status_code == 422
    assert client.post("/api/reservations", json=booking(time="23:59")).status_code == 422
    assert client.post("/api/reservations", json=booking(adults=0)).status_code == 422
    assert client.post("/api/reservations", json=booking(code="BAD")).status_code == 422
    assert client.post("/api/reservations", json=booking(when=db.today())).status_code == 422


def test_code_cannot_be_used_twice(client):
    assert client.post("/api/reservations", json=booking()).status_code == 201
    assert client.post("/api/reservations", json=booking()).status_code == 409
    assert client.post("/api/reservations", json=booking(code="FL-3MVK")).status_code == 409   # a sample's code


def test_cancel_frees_the_places(client):
    client.post("/api/reservations", json=booking())
    r = client.post("/api/reservations/cancel", json={"code": "FL-TEST", "lastName": "ng"})
    assert r.status_code == 200
    assert r.json()["reservation"]["status"] == "cancelled"
    assert client.get("/api/places").json()["places"] == []
    again = client.post("/api/reservations/cancel", json={"code": "FL-TEST", "lastName": "ng"})
    assert again.status_code == 409


def test_database_file_is_not_served(client):
    client.get("/api/catalog")
    assert client.get("/backend/flukeline.db").status_code == 404
    assert client.get("/backend/schema.sql").status_code == 404
