import { TourData } from "./tour-data.js";
import { TripBook } from "./trip-book.js";

/**
 * Connects the page's trip book to Flukeline's server and its database
 * (backend/data_api.py), when the page is served by that server.
 *
 * - The tours, spots, species, practices, badges and limits come from the
 *   database, in place of the copy in tour-data.js.
 * - Places taken by everyone's stored reservations count on every departure.
 * - A new reservation is saved on the server, and a cancel is sent there too.
 * - The visitor's own reservation codes are kept in this browser, so their
 *   reservations come back after a refresh, and any stored reservation can be
 *   looked up by code and last name.
 *
 * Without the server (tools/serve.py, or the tests), connect() gives null and
 * the page works from tour-data.js alone, keeping reservations in memory.
 */
export class ServerSync {
  /** Where this browser keeps the visitor's own codes and last names. */
  static KEY = "flukeline.myReservations";

  /** How long to wait for the server, in milliseconds. */
  static TIMEOUT = 4000;

  /**
   * :param base: the site's address, such as "http://127.0.0.1:5530"
   */
  constructor(base) {
    this.base = base;
    this.taken = new Map();
    this.onProblem = null;
    this.onChange = null;
  }

  /**
   * Reach the server, load the catalog from the database and the places
   * taken, and make every trip book in this window use them.
   *
   * :return: the connection, or null when the page has no server
   */
  static async connect() {
    const location = globalThis.location;
    if (!location || !/^https?:$/.test(location.protocol) || typeof fetch !== "function") return null;
    const sync = new ServerSync(location.origin);
    try {
      const catalog = await sync.call("GET", "/api/catalog");
      if (!catalog || !Array.isArray(catalog.tours) || catalog.tours.length === 0) return null;
      ServerSync.applyCatalog(catalog);
      await sync.loadPlaces();
    } catch (error) {
      return null;
    }
    TripBook.store = sync;
    return sync;
  }

  /**
   * Put the database's catalog in place of tour-data.js's copy.
   *
   * :param catalog: tours, spots, species, practices, badges and limits
   */
  static applyCatalog(catalog) {
    TourData.TOURS = catalog.tours;
    if (catalog.spots) TourData.SPOTS = catalog.spots;
    if (catalog.species) TourData.SPECIES = catalog.species;
    if (catalog.practices) TourData.PRACTICES = catalog.practices;
    if (Array.isArray(catalog.badges) && catalog.badges.length) TourData.BADGES = catalog.badges;
    const limits = catalog.limits || {};
    if (Number.isInteger(limits.conservationFee)) TourData.CONSERVATION_FEE = limits.conservationFee;
    if (Number.isInteger(limits.maxPlaces)) TourData.MAX_PLACES = limits.maxPlaces;
    if (Number.isInteger(limits.maxTrips)) TourData.MAX_TRIPS = limits.maxTrips;
    if (Number.isInteger(limits.bookAheadDays)) TourData.BOOK_AHEAD_DAYS = limits.bookAheadDays;
  }

  /**
   * Call the data API.
   *
   * :param method: "GET" or "POST"
   * :param path: such as "/api/places"
   * :param body: the JSON body for a POST
   * :return: the answer's JSON; an Error with status and errors when refused
   */
  async call(method, path, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ServerSync.TIMEOUT);
    try {
      const response = await fetch(this.base + path, {
        method: method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const error = new Error(ServerSync.message(data) || `The server answered ${response.status}.`);
        error.status = response.status;
        error.errors = data?.detail?.errors || null;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  /** The first message in a refusal from the data API. */
  static message(data) {
    const errors = data?.detail?.errors;
    return errors ? Object.values(errors).join(" ") : "";
  }

  static key(tourId, date, time) {
    return `${tourId} ${date} ${time}`;
  }

  /** Load the places taken by stored reservations. */
  async loadPlaces() {
    const data = await this.call("GET", "/api/places");
    this.taken = new Map();
    for (const row of data.places || []) this.taken.set(ServerSync.key(row.tourId, row.date, row.time), row.taken);
  }

  /**
   * Places taken by stored reservations on one departure.
   */
  placesTaken(tourId, date, time) {
    return this.taken.get(ServerSync.key(tourId, date, time)) || 0;
  }

  /** Add or take away a reservation's places. */
  count(reservation, sign) {
    for (const trip of reservation.trips) {
      const key = ServerSync.key(trip.tourId, trip.date, trip.time);
      this.taken.set(key, Math.max(0, (this.taken.get(key) || 0) + sign * (trip.adults + trip.children)));
    }
  }

  /**
   * Bring back the visitor's own reservations into a trip book, from the
   * codes this browser kept.
   *
   * :param book: the page's trip book
   * :return: how many came back
   */
  async restore(book) {
    let count = 0;
    for (const mine of ServerSync.remembered()) {
      try {
        if (await this.fetchInto(book, mine.code, mine.lastName)) count += 1;
      } catch (error) {
        // The server may be busy. The code stays remembered for the next visit.
      }
    }
    return count;
  }

  /**
   * Look a reservation up on the server and put it in a trip book.
   *
   * :return: the reservation in the book, or null when the server has none
   */
  async fetchInto(book, code, lastName) {
    try {
      const data = await this.call("POST", "/api/reservations/lookup", { code: code, lastName: lastName });
      return book.adopt(data.reservation);
    } catch (error) {
      if (error.status === 404 || error.status === 422) return null;
      throw error;
    }
  }

  /**
   * Save a new reservation that the trip book just made. Until the server
   * says yes, its places count in the book itself.
   *
   * :param reservation: the new reservation
   * :return: a promise of true when stored, false when refused
   */
  async save(reservation) {
    try {
      await this.call("POST", "/api/reservations", {
        code: reservation.code,
        contact: reservation.contact,
        trips: reservation.trips.map((trip) => TripBook.copyTrip(trip)),
      });
    } catch (error) {
      reservation.saveProblem = `We couldn't save reservation ${reservation.code} on our server: ${error.message}`;
      if (error.status === 409) await this.loadPlaces().catch(() => {});
      if (this.onProblem) this.onProblem(reservation.saveProblem, reservation);
      return false;
    }
    reservation.saved = true;
    this.count(reservation, 1);
    ServerSync.remember(reservation.code, reservation.contact.lastName);
    if (this.onChange) this.onChange();
    return true;
  }

  /**
   * Send a cancel that the trip book just made. The places are freed at once.
   *
   * :param reservation: the cancelled reservation
   * :return: a promise of true when the server cancelled it too
   */
  async cancel(reservation) {
    this.count(reservation, -1);
    try {
      await this.call("POST", "/api/reservations/cancel",
        { code: reservation.code, lastName: reservation.contact.lastName });
      return true;
    } catch (error) {
      if (this.onProblem) this.onProblem(`We couldn't cancel ${reservation.code} on our server: ${error.message}`, reservation);
      await this.loadPlaces().catch(() => {});
      if (this.onChange) this.onChange();
      return false;
    }
  }

  /** The codes and last names this browser kept. */
  static remembered() {
    try {
      const list = JSON.parse(globalThis.localStorage?.getItem(ServerSync.KEY) || "[]");
      return Array.isArray(list) ? list.filter((item) => item && item.code && item.lastName) : [];
    } catch (error) {
      return [];
    }
  }

  /** Keep a code and last name in this browser. */
  static remember(code, lastName) {
    try {
      const list = ServerSync.remembered().filter((item) => item.code !== code);
      list.push({ code: code, lastName: lastName });
      globalThis.localStorage?.setItem(ServerSync.KEY, JSON.stringify(list.slice(-20)));
    } catch (error) {
      // Private windows may refuse storage. The reservation is stored on the server all the same.
    }
  }
}
