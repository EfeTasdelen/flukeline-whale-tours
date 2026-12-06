"""Flukeline's data API: the tour catalog and reservations, kept in SQLite (db.py).

  GET  /api/catalog               tours, spots, species, practices, badges and booking limits
  GET  /api/places                places taken by stored reservations, per departure (no names)
  POST /api/reservations          store a new reservation {code, contact, trips}
  POST /api/reservations/lookup   {code, lastName} -> the reservation
  POST /api/reservations/cancel   {code, lastName} -> the cancelled reservation

The page checks every booking rule itself first (js/trip-rules.js) and shows the messages.
The server checks again what matters for the data: real tours, dates and times, the party
size, the trip limit and, above all, that the departure still has room.
"""
from __future__ import annotations

import re
from datetime import date, timedelta

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from . import db

router = APIRouter(prefix="/api")

TOO_LATE_TO_CANCEL = ("Your first trip is today or has passed, so this reservation can't be cancelled online. "
                      "Please call us on 555-0193.")
NOT_FOUND = "We couldn't find a reservation with that code and last name."
CODE = re.compile(r"^FL-[A-HJ-NP-Z2-9]{4}$")


class Contact(BaseModel):
    firstName: str = Field(max_length=60)
    lastName: str = Field(max_length=60)
    email: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=40)
    notes: str = Field(default="", max_length=500)


class Trip(BaseModel):
    tourId: str = Field(max_length=60)
    date: str = Field(max_length=10)
    time: str = Field(max_length=5)
    adults: int = Field(ge=0, le=99)
    children: int = Field(ge=0, le=99)
    under4s: int = Field(ge=0, le=99)


class NewReservation(BaseModel):
    code: str = Field(max_length=10)
    contact: Contact
    trips: list[Trip] = Field(min_length=1, max_length=10)


class Lookup(BaseModel):
    code: str = Field(max_length=20)
    lastName: str = Field(max_length=60)


def refuse(status: int, field: str, message: str):
    raise HTTPException(status, detail={"errors": {field: message}})


@router.get("/catalog")
def get_catalog():
    with db.connect() as conn:
        return db.catalog(conn)


@router.get("/places")
def get_places():
    with db.connect() as conn:
        return {"today": db.today(), "places": db.stored_places(conn)}


@router.post("/reservations", status_code=201)
def create_reservation(body: NewReservation):
    code = body.code.strip().upper()
    if not CODE.match(code):
        refuse(422, "code", "The reservation code isn't valid.")
    contact = {k: v.strip() for k, v in body.contact.model_dump().items()}
    if not contact["firstName"] or not contact["lastName"]:
        refuse(422, "lastName", "Enter your first and last name.")
    with db.connect() as conn:
        conn.execute("BEGIN IMMEDIATE")   # nobody else books between the check and the insert
        if db.code_in_use(conn, code):
            refuse(409, "code", "That reservation code is already used.")
        if len(body.trips) > db.limit(conn, "maxTrips"):
            refuse(422, "basket", f"You can reserve up to {db.limit(conn, 'maxTrips')} trips at a time.")
        by_id = {t["id"]: t for t in db.tours(conn)}
        first_day = (date.fromisoformat(db.today()) + timedelta(days=1)).isoformat()
        last_day = (date.fromisoformat(db.today()) + timedelta(days=db.limit(conn, "bookAheadDays"))).isoformat()
        seen = set()
        trips = []
        for trip in body.trips:
            t = trip.model_dump()
            tour = by_id.get(t["tourId"])
            if not tour:
                refuse(422, "basket", f"There is no tour called {t['tourId']}.")
            try:
                valid_date = date.fromisoformat(t["date"]).isoformat() == t["date"]
            except ValueError:
                valid_date = False
            if not valid_date or not (first_day <= t["date"] <= last_day) or not db.runs_on(tour, t["date"]):
                refuse(422, "basket", f"{tour['name']} doesn't run on {t['date']}, or that date can't be booked.")
            if t["time"] not in tour["times"]:
                refuse(422, "basket", f"{tour['name']} doesn't leave at {t['time']}.")
            party = t["adults"] + t["children"]
            if party < 1 or party > db.limit(conn, "maxPlaces"):
                refuse(422, "basket", f"Each trip takes 1 to {db.limit(conn, 'maxPlaces')} places.")
            key = (t["tourId"], t["date"], t["time"])
            if key in seen:
                refuse(422, "basket", "Each trip can appear only once in a reservation.")
            seen.add(key)
            left = tour["places"] - db.places_taken(conn, *key)
            if party > left:
                refuse(409, "basket", f"{tour['name']} on {t['date']} at {t['time']} has only {max(left, 0)} "
                                      f"places left now. Please pick another departure.")
            trips.append(t)
        db.insert_reservation(conn, code, contact, trips)
        return {"reservation": db.find_reservation(conn, code, contact["lastName"])}


@router.post("/reservations/lookup")
def lookup_reservation(body: Lookup):
    with db.connect() as conn:
        found = db.find_reservation(conn, body.code, body.lastName)
    if not found:
        refuse(404, "code", NOT_FOUND)
    return {"reservation": found}


@router.post("/reservations/cancel")
def cancel_reservation(body: Lookup):
    with db.connect() as conn:
        conn.execute("BEGIN IMMEDIATE")
        found = db.find_reservation(conn, body.code, body.lastName)
        if not found:
            refuse(404, "code", NOT_FOUND)
        if found["status"] == "cancelled":
            refuse(409, "code", "This reservation is already cancelled.")
        if min(t["date"] for t in found["trips"]) <= db.today():
            refuse(409, "code", TOO_LATE_TO_CANCEL)
        db.set_cancelled(conn, found["code"])
        return {"reservation": db.find_reservation(conn, found["code"], body.lastName)}
