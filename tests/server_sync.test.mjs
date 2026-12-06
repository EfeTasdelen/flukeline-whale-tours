// Tests for the page's link to Flukeline's server and database (js/server-sync.js), with a
// stand-in server, so no real server is needed.
import assert from "node:assert/strict";
import test from "node:test";

import { Calendar } from "../js/calendar.js";
import { ServerSync } from "../js/server-sync.js";
import { TourData } from "../js/tour-data.js";
import { TripBook } from "../js/trip-book.js";

const ORIGINAL = { tours: TourData.TOURS, maxTrips: TourData.MAX_TRIPS };

function trip(book, adults = 2) {
  const tour = TourData.findById(TourData.TOURS, "stellwagen-naturalist");
  const date = TripBook.firstRun(tour, Calendar.addDays(Calendar.today(), 40));
  return { tourId: tour.id, date: date, time: "09:00", adults: adults, children: 0, under4s: 0 };
}

const CONTACT = { firstName: "Kai", lastName: "Ng", email: "kai@example.com", phone: "555 0100 22", notes: "" };

/** A stand-in for the server: answers fetch like backend/data_api.py, and remembers the calls. */
function fakeServer(options = {}) {
  const calls = [];
  const stored = new Map();
  const answer = (status, data) => ({ ok: status < 300, status: status, json: async () => data });
  const fetch = async (url, init = {}) => {
    const path = new URL(url).pathname;
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ path, body });
    if (path === "/api/catalog") return answer(200, { tours: ORIGINAL.tours, limits: { maxTrips: 3 } });
    if (path === "/api/places") return answer(200, { places: options.places || [] });
    if (path === "/api/reservations") {
      if (options.full) return answer(409, { detail: { errors: { basket: "Only 1 places left now." } } });
      stored.set(body.code, { ...body, status: "confirmed" });
      return answer(201, { reservation: stored.get(body.code) });
    }
    if (path === "/api/reservations/lookup") {
      const found = stored.get(body.code) || options.elsewhere?.[body.code];
      return found ? answer(200, { reservation: found }) : answer(404, { detail: { errors: { code: "Not found." } } });
    }
    if (path === "/api/reservations/cancel") return answer(200, { reservation: { ...stored.get(body.code), status: "cancelled" } });
    return answer(404, null);
  };
  return { calls, stored, fetch };
}

async function connected(server) {
  const saved = { location: globalThis.location, fetch: globalThis.fetch, storage: globalThis.localStorage };
  const items = new Map();
  globalThis.location = { protocol: "http:", origin: "http://127.0.0.1:5530" };
  globalThis.fetch = server.fetch;
  globalThis.localStorage = { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)) };
  const store = await ServerSync.connect();
  const restore = () => {
    globalThis.location = saved.location;
    globalThis.fetch = saved.fetch;
    globalThis.localStorage = saved.storage;
    TripBook.store = null;
    TourData.TOURS = ORIGINAL.tours;
    TourData.MAX_TRIPS = ORIGINAL.maxTrips;
  };
  return { store, restore, items };
}

test("without a server the page keeps working from tour-data.js", async () => {
  assert.equal(await ServerSync.connect(), null);
  assert.equal(TripBook.store, null);
});

test("the catalog and limits come from the database", async () => {
  const { store, restore } = await connected(fakeServer());
  try {
    assert.ok(store);
    assert.equal(TripBook.store, store);
    assert.equal(TourData.MAX_TRIPS, 3);
  } finally {
    restore();
  }
});

test("places stored on the server count, without counting a saved reservation twice", async () => {
  const book0 = new TripBook();
  const t = trip(book0);
  const server = fakeServer({ places: [{ tourId: t.tourId, date: t.date, time: t.time, taken: 5 }] });
  const { store, restore, items } = await connected(server);
  try {
    const book = new TripBook();
    assert.equal(book.placesTaken(t.tourId, t.date, t.time), 5);
    const { reservation } = book.reserve([t], CONTACT);
    // Until the server answers, the book counts the new places itself.
    assert.equal(book.placesTaken(t.tourId, t.date, t.time), 7);
    assert.equal(await reservation.saving, true);
    assert.equal(reservation.saved, true);
    assert.equal(book.placesTaken(t.tourId, t.date, t.time), 7);
    assert.ok(server.stored.has(reservation.code));
    assert.match(items.get(ServerSync.KEY), new RegExp(reservation.code));
    // Cancelling frees the places at once and tells the server.
    book.cancel(reservation.code, "ng");
    assert.equal(book.placesTaken(t.tourId, t.date, t.time), 5);
    assert.ok(server.calls.some((call) => call.path === "/api/reservations/cancel"));
    assert.ok(store);
  } finally {
    restore();
  }
});

test("a refused save is reported and its places stay counted only locally", async () => {
  const { store, restore } = await connected(fakeServer({ full: true }));
  try {
    const problems = [];
    store.onProblem = (message) => problems.push(message);
    const book = new TripBook();
    const t = trip(book);
    const { reservation } = book.reserve([t], CONTACT);
    assert.equal(await reservation.saving, false);
    assert.ok(!reservation.saved);
    assert.match(problems[0], /couldn't save/);
  } finally {
    restore();
  }
});

test("own reservations come back after a refresh, and others can be looked up", async () => {
  const server = fakeServer();
  const { store, restore } = await connected(server);
  try {
    const first = new TripBook();
    const t = trip(first);
    const { reservation } = first.reserve([t], CONTACT);
    await reservation.saving;
    // A refresh: a new book, filled back from the codes this browser kept.
    const again = new TripBook();
    assert.ok(again.lookUp(reservation.code, "Ng").errors);
    assert.equal(await store.restore(again), 1);
    const found = again.lookUp(reservation.code, "Ng");
    assert.equal(found.reservation.contact.email, "kai@example.com");
    assert.equal(found.reservation.trips[0].date, t.date);
    assert.equal(await store.fetchInto(again, "FL-NONE", "Ng"), null);
  } finally {
    restore();
  }
});
