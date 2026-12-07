import { Calendar } from "./calendar.js";
import { DEMO_RATINGS, DEMO_REVIEWS, stars } from "./demo-ratings.js";
import { FareCalculator } from "./fare-calculator.js";
import { TOUR_PHOTOS, creditsFor } from "./photos.js";
import { TourData } from "./tour-data.js";
import { TripBook } from "./trip-book.js";

/**
 * A tour's own page (index.html#tour-<tour id>): photos, key facts, what is
 * included, the trip from start to end, the meeting point, its ethics practices,
 * sample reviews, and a booking box with a calendar of the days it runs.
 *
 * The booking box shows the places left from the page's own trip book.
 * "Check availability" fills the search with the date and tickets and runs it,
 * so the results, the basket and the reservation work as before.
 */
export class TourDetail {
  /**
   * Get ready to show one tour.
   *
   * :param doc: the page's document
   * :param id: the tour id
   * :param page: the running tours page (App.page), whose trip book and search it uses
   */
  constructor(doc, id, page) {
    this.doc = doc;
    this.page = page;
    this.tour = TourData.TOURS.find((tour) => tour.id === id) || null;
    this.book = page ? page.book : new TripBook();
    const range = { first: Calendar.addDays(Calendar.today(), 1), last: Calendar.addDays(Calendar.today(), TourData.BOOK_AHEAD_DAYS) };
    this.range = range;
    this.date = this.tour ? this.firstRunDay() : null;
    this.time = this.tour ? this.tour.times[0] : null;
    this.month = this.date ? this.date.slice(0, 7) : range.first.slice(0, 7);
    this.party = { adults: 2, children: 0, under4s: 0 };
  }

  /**
   * Render the tour into a container, or a message when there is no such tour.
   *
   * :param main: the container, emptied first
   */
  render(main) {
    main.replaceChildren();
    if (!this.tour) {
      main.insertAdjacentHTML("beforeend", '<p class="crumbs"><a href="#home">Home</a></p><h2>Tour not found</h2><p>We couldn\'t find that tour. <a href="#trips">See all our tours</a>.</p>');
      return;
    }
    const tour = this.tour;
    const spot = TourData.SPOTS[tour.spotId];
    const badge = TourData.badgeOf(tour);
    const rating = DEMO_RATINGS[tour.id];
    const photos = TOUR_PHOTOS[tour.id] || ["fluke", "boat", "blow", "breach", "harbour"];
    const hours = Math.floor(tour.minutes / 60);
    const rest = tour.minutes % 60;
    const length = rest ? `${hours} h ${rest} min` : `${hours} hours`;
    const text = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const follows = Object.entries(TourData.PRACTICES).filter(([key]) => tour.practices.includes(key));
    const misses = Object.entries(TourData.PRACTICES).filter(([key]) => !tour.practices.includes(key));
    const species = tour.species.map((id) => TourData.SPECIES[id]);
    const back = (time) => {
      const [h, m] = time.split(":").map(Number);
      const end = h * 60 + m + tour.minutes;
      return Calendar.formatTime(`${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`);
    };
    const firstTime = tour.times[0];
    const [fh, fm] = firstTime.split(":").map(Number);
    const meetAt = Calendar.formatTime(`${String(Math.floor((fh * 60 + fm - 30) / 60)).padStart(2, "0")}:${String((fh * 60 + fm - 30) % 60).padStart(2, "0")}`);
    main.insertAdjacentHTML("beforeend", `
      <p class="crumbs"><a href="#home">Home</a> › <a href="#trips">Tours</a> › <a href="#spots">${text(spot.name)}</a> › ${text(tour.name)}</p>
      <div class="tour-title">
        <span class="ribbon ribbon-${badge.id}">${text(badge.label)}${tour.certification ? " · " + text(tour.certification) : ""}</span>
        <h1>${text(tour.name)}</h1>
        <p class="tour-sub">
          ${rating ? `<span class="stars"><span class="star-marks" aria-hidden="true">${stars(rating.score)}</span><strong>${rating.score}</strong><span>(${rating.count.toLocaleString("en-US")} sample reviews)</span></span>` : ""}
          <span>${text(spot.name)}, ${text(spot.country)}</span><span>By ${text(tour.operator)}</span>
        </p>
      </div>
      <div class="gallery" aria-label="Photos">
        ${photos.map((scene, i) => `<div class="gallery-photo" data-photo="${scene}"></div>`).join("")}
      </div>
      <p class="photo-credit">Photos: ${text(creditsFor(photos).join(", "))} on <a href="https://unsplash.com/license">Unsplash</a>. Not taken on this tour.</p>
      <div class="tour-layout">
        <div class="tour-main">
          <ul class="keyfacts">
            <li><b>${length}</b>Duration</li>
            <li><b>${tour.times.map(Calendar.formatTime).join(" · ")}</b>${text(Calendar.describeDays(tour.days).replace(/^on /, ""))}</li>
            <li><b>${text(Calendar.describeMonths(tour.months))}</b>Season</li>
            <li><b>${tour.places} places</b>${tour.vessel ? `On the ${text(tour.vessel)}` : "On foot"}</li>
          </ul>
          <section class="blk"><h2>About this tour</h2>
            <ul class="highlights">${tour.highlights.map((h) => `<li>${text(h)}</li>`).join("")}</ul>
            <p>Whales often seen here: ${text(species.join(", "))}. Whales are wild, so no one can promise a sighting.</p>
          </section>
          <section class="blk"><h2>Good to know</h2>
            <ul class="inc">
              <li class="y">${tour.minAge > 0 ? `Ages ${tour.minAge} and over` : "All ages, under 4s go free"}</li>
              <li class="y">Free cancellation until the end of the day before</li>
              <li class="y">Pay the operator at the pier, nothing to pay online</li>
              <li class="y">Marine conservation fee of $2 per passenger aged 4 and over</li>
              <li class="${tour.dogsWelcome ? "y" : "n"}">${tour.dogsWelcome ? "Dogs on a lead welcome" : "No dogs, but assistance dogs are welcome"}</li>
              <li class="${tour.practices.includes("naturalist") ? "y" : "n"}">${tour.practices.includes("naturalist") ? "A naturalist on every trip" : "No naturalist on board"}</li>
            </ul>
            <p class="access">${text(tour.access)}</p>
          </section>
          <section class="blk"><h2>Your trip</h2>
            <ol class="timeline">
              <li><b>${meetAt} · Meet the crew at ${text(tour.departsFrom)}</b><span>Be there 30 minutes before departure. Boats leave on time.</span></li>
              <li><b>${Calendar.formatTime(firstTime)} · Leave the pier${tour.vessel ? ` on the ${text(tour.vessel)}` : ""}</b><span>A safety talk, then out to where the whales feed.</span></li>
              <li><b>Watching whales</b><span>${badge.id === "none" ? "Time with the whales depends on the skipper." : "At most 30 minutes with each group, so the whales are never crowded."}</span></li>
              <li><b>${back(firstTime)} · Back at the pier</b><span>${length} in all. Later departures: ${tour.times.slice(1).map(Calendar.formatTime).join(", ") || "none"}.</span></li>
            </ol>
          </section>
          <section class="blk"><h2>Meeting point</h2>
            <div class="meet-map" aria-hidden="true"><svg viewBox="0 0 800 250" preserveAspectRatio="xMidYMid slice"><rect width="800" height="250" fill="#0c2236"/><path d="M0 0 L800 0 L800 90 C700 110 620 80 540 100 C470 118 420 90 360 105 C260 130 160 95 0 110Z" fill="#1d4561"/><path d="M370 100 L382 165" stroke="#7ae6d4" stroke-width="6" stroke-linecap="round"/><g stroke="rgba(122,230,212,.1)">${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 50} 0V250"/>`).join("")}${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${i * 50}H800"/>`).join("")}</g></svg><span class="meet-pin">${text(tour.departsFrom.split(",")[0])}</span></div>
            <p>${text(tour.departsFrom)}. Meet the crew there 30 minutes before departure. <a href="policies.html#meeting-point">More about meeting points</a>.</p>
          </section>
          <section class="blk"><h2>${badge.id === "none" ? "Its ethics practices" : `Why it earned ${badge.id}`}</h2>
            <p class="practice-sum">Follows ${follows.length} of ${Object.keys(TourData.PRACTICES).length} good practices. <a href="policies.html#ethics">How badges work</a>.</p>
            <ul class="prac">${follows.map(([, t]) => `<li class="y">${text(t)}</li>`).join("")}${misses.map(([, t]) => `<li class="n">${text(t)}</li>`).join("")}</ul>
          </section>
          ${rating ? `<section class="blk"><h2>Traveller reviews</h2>
            <div class="rating"><div><p class="big">${rating.score}</p><p class="stars"><span class="star-marks" aria-hidden="true">${stars(rating.score)}</span></p><p class="count">${rating.count.toLocaleString("en-US")} reviews</p></div>
            <div class="bars">${rating.bars.map((pct, i) => `<div><span>${5 - i} stars</span><i style="--w:${pct}%"></i><span>${pct}%</span></div>`).join("")}</div></div>
            ${DEMO_REVIEWS.map((r) => `<article class="review"><p class="who"><span class="av" aria-hidden="true">${text(r.name[0])}</span><span><b>${text(r.name)}</b><small>${text(r.trip)}</small></span></p><p class="stars"><span class="star-marks">${stars(r.stars)}</span></p><p>${text(r.text)}</p></article>`).join("")}
            <p class="sample-note">Ratings and reviews are sample data for this demo.</p>
          </section>` : ""}
        </div>
        <aside class="book-box" aria-labelledby="book-heading">
          <h2 id="book-heading" class="visually-hidden">Book this tour</h2>
          <p class="from">From <strong>${FareCalculator.money(tour.adultPrice).replace(/\.00$/, "")}</strong> per adult</p>
          <p class="free">✓ Free cancellation until the day before</p>
          <div class="cal" id="cal"></div>
          <div class="slots" id="slots" role="group" aria-label="Departure time"></div>
          <div class="party">
            <label>Adults<select id="bk-adults"></select></label>
            <label>Children 4–15<select id="bk-children"></select></label>
            ${tour.minAge > 0 ? "" : '<label>Under 4s<select id="bk-under4s"></select></label>'}
          </div>
          <p class="total"><span>Total</span><strong id="bk-total"></strong></p>
          <p class="bk-note" id="bk-note"></p>
          <button type="button" class="book-go" id="bk-go">Check availability</button>
          <ul class="perks"><li>Pay at the pier, no card needed</li><li>Weather call on the morning of your trip</li><li>Questions? <a href="#assistant">Ask our AI guide</a></li></ul>
        </aside>
      </div>`);
    for (const [id, from, chosen] of [["bk-adults", 0, 2], ["bk-children", 0, 0], ["bk-under4s", 0, 0]]) {
      const select = this.doc.getElementById(id);
      if (!select) continue;
      for (let n = from; n <= TourData.MAX_PLACES; n += 1) select.append(new Option(String(n), String(n), n === chosen, n === chosen));
      select.addEventListener("change", () => {
        this.party[id.replace("bk-", "")] = Number(select.value);
        this.update();
      });
    }
    this.doc.getElementById("bk-go").addEventListener("click", () => this.check());
    this.update();
  }

  /**
   * Run the page's search for the chosen date and tickets, at this tour's spot.
   * Without the page (tour.html on its own), go to it with the search in the address.
   */
  check() {
    if (!this.date) return;
    if (!this.page) {
      const query = new URLSearchParams({ spot: this.tour.spotId, date: this.date, adults: String(this.party.adults), children: String(this.party.children), under4s: String(this.party.under4s) });
      this.doc.defaultView.location.href = `index.html?${query}`;
      return;
    }
    const set = (id, value) => { this.doc.getElementById(id).value = String(value); };
    set("find-spot", this.tour.spotId);
    set("find-date", this.date);
    set("find-adults", this.party.adults);
    set("find-children", this.party.children);
    set("find-under4s", this.party.under4s);
    this.page.search({ preventDefault() {} });
  }

  /**
   * The first day from tomorrow the tour runs, within the booking window.
   *
   * :return: the date as "YYYY-MM-DD", or null
   */
  firstRunDay() {
    for (let day = this.range.first; day <= this.range.last; day = Calendar.addDays(day, 1)) {
      if (Calendar.runsOn(this.tour, day)) return day;
    }
    return null;
  }

  /** Draw the calendar, the times and the price for the chosen date and tickets. */
  update() {
    this.drawCalendar();
    const departures = this.date ? this.book.departures(this.date, this.party, this.tour.spotId) : { departures: [] };
    const mine = (departures.departures || []).filter((d) => d.tourId === this.tour.id);
    const slots = this.doc.getElementById("slots");
    slots.replaceChildren();
    for (const time of this.tour.times) {
      const departure = mine.find((d) => d.time === time);
      const button = this.doc.createElement("button");
      button.type = "button";
      button.className = "slot";
      button.setAttribute("aria-pressed", String(time === this.time));
      const left = departure ? (departure.placesLeft > 0 ? `${departure.placesLeft} places left` : "Full") : "";
      button.innerHTML = `${Calendar.formatTime(time)}<small>${left}</small>`;
      button.addEventListener("click", () => { this.time = time; this.update(); });
      slots.append(button);
    }
    const quote = FareCalculator.quote(this.tour, this.party);
    this.doc.getElementById("bk-total").textContent = FareCalculator.money(quote.total);
    const note = this.doc.getElementById("bk-note");
    const chosen = mine.find((d) => d.time === this.time);
    note.textContent = !this.date ? "No departures in the next months." : (chosen && chosen.problem ? chosen.problem : `${Calendar.format(this.date)} at ${Calendar.formatTime(this.time)}.`);
  }

  /** Draw one month, with the days the tour runs and can be booked. */
  drawCalendar() {
    const box = this.doc.getElementById("cal");
    const [year, month] = this.month.split("-").map(Number);
    const first = new Date(Date.UTC(year, month - 1, 1));
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const offset = (first.getUTCDay() + 6) % 7;
    const name = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    let cells = "";
    for (let i = 0; i < offset; i += 1) cells += "<span></span>";
    for (let d = 1; d <= days; d += 1) {
      const iso = `${this.month}-${String(d).padStart(2, "0")}`;
      const open = iso >= this.range.first && iso <= this.range.last && Calendar.runsOn(this.tour, iso);
      cells += open
        ? `<button type="button" class="day${iso === this.date ? " sel" : ""}" data-day="${iso}" aria-pressed="${iso === this.date}">${d}</button>`
        : `<span class="day off" aria-disabled="true">${d}</span>`;
    }
    box.innerHTML = `<p class="cal-head"><button type="button" class="cal-nav" data-step="-1" aria-label="Previous month">‹</button><strong>${name}</strong><button type="button" class="cal-nav" data-step="1" aria-label="Next month">›</button></p>
      <div class="cal-grid"><b>Mo</b><b>Tu</b><b>We</b><b>Th</b><b>Fr</b><b>Sa</b><b>Su</b>${cells}</div>`;
    for (const day of box.querySelectorAll("[data-day]")) day.addEventListener("click", () => { this.date = day.dataset.day; this.update(); });
    for (const nav of box.querySelectorAll("[data-step]")) {
      nav.addEventListener("click", () => {
        const next = new Date(Date.UTC(year, month - 1 + Number(nav.dataset.step), 1));
        this.month = next.toISOString().slice(0, 7);
        this.drawCalendar();
      });
    }
  }
}

