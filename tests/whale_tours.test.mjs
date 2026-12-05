// Checks what makes Flukeline a whale-watching site: ethics badges, seasons, watching
// spots and prices, through the same actions the assistant and Deepwatch's agent call.
// Run: node --test "tests/*.test.mjs"
// Today is pinned to Wed, Nov 11, 2026 in site_harness.mjs. In November only the
// Monterey Bay tours are in season. Tomorrow's 9 am Monterey Canyon Biologist Trip has
// 2 places left. Sat, Jul 10, 2027 is in season at Cape Cod Bay.
import assert from "node:assert/strict";
import test from "node:test";
import { TourData } from "../js/tour-data.js";
import { SiteHarness } from "./site_harness.mjs";

const SUMMER_SATURDAY = "2027-07-10";

/**
 * Tests for the whale-watching parts of the site.
 */
class WhaleToursTest {
  /**
   * Each tour's badge follows from its practices, and the state read says why.
   */
  static async testBadgesFollowThePractices() {
    const state = await SiteHarness.state();
    const byId = new Map(state.tours.map((tour) => [tour.id, tour]));
    assert.equal(byId.get("stellwagen-naturalist").ethics.badge, "gold");
    assert.equal(byId.get("stellwagen-naturalist").ethics.practices, "6 of 6");
    assert.equal(byId.get("quiet-fluke-sail").ethics.badge, "silver");
    assert.equal(byId.get("bay-express").ethics.badge, "none");
    assert.equal(byId.get("bay-express").ethics.misses.length, 4);
    assert.equal(byId.get("stellwagen-naturalist").spotId, "cape-cod");
    assert.deepEqual(state.spots.map((spot) => spot.id), ["cape-cod", "monterey", "husavik", "azores"]);
    for (const tour of TourData.TOURS) {
      for (const practice of tour.practices) {
        assert.ok(TourData.PRACTICES[practice], `${tour.id} lists an unknown practice ${practice}.`);
      }
      for (const species of tour.species) {
        assert.ok(TourData.SPECIES[species], `${tour.id} lists an unknown species ${species}.`);
      }
    }
  }

  /**
   * In November only the Monterey tours run, and the gold-badge tour comes first.
   */
  static async testWinterListsMontereyGoldFirst() {
    const result = await SiteHarness.result("find_departures", { date: "2026-11-14", adults: 2, children: 0, under4s: 0 });
    assert.equal(result.ok, true);
    assert.deepEqual(new Set(result.departures.map((d) => d.spot)), new Set(["Monterey Bay"]));
    assert.deepEqual(result.departures.map((d) => `${d.tourId} ${d.time} ${d.ethicsBadge}`), [
      "monterey-biologist 09:00 gold",
      "monterey-biologist 13:00 gold",
      "monterey-express 11:00 none",
      "monterey-express 15:00 none",
    ]);
  }

  /**
   * At one spot in summer, departures come gold, then silver, then no badge.
   */
  static async testSpotFilterAndBadgeOrder() {
    const result = await SiteHarness.result("find_departures", { date: SUMMER_SATURDAY, adults: 2, children: 1, under4s: 0, spotId: "cape-cod" });
    assert.equal(result.spot, "Cape Cod Bay");
    assert.deepEqual(result.departures.map((d) => `${d.tourId} ${d.time}`), [
      "stellwagen-naturalist 09:00",
      "stellwagen-naturalist 13:30",
      "quiet-fluke-sail 08:30",
      "bay-express 10:00",
      "bay-express 14:30",
    ]);
    // 2 adults x $72 + 1 child x $42 + 3 passengers x $2 conservation fee = $192.00.
    assert.equal(result.departures[0].price.total, "$192.00");
    assert.equal(result.departures[0].ethicsPractices, "6 of 6");
  }

  /**
   * A tour out of its season is refused with the season, and the basket stays as it was.
   */
  static async testOutOfSeasonIsRefused() {
    SiteHarness.emptyBasketOnPage();
    const before = await SiteHarness.state();
    const result = await SiteHarness.result("add_trip_to_basket", {
      tourId: "stellwagen-naturalist",
      date: "2026-11-14",
      time: "09:00",
      adults: 2,
      children: 0,
      under4s: 0,
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /April to October/);
    const after = await SiteHarness.state();
    assert.deepEqual(after.basket, before.basket);
  }

  /**
   * Other people's reservations fill tomorrow's 9 am biologist trip to 2 places left.
   */
  static async testSeededPlacesLeft() {
    const result = await SiteHarness.result("find_departures", { date: "2026-11-12", adults: 3, children: 0, under4s: 0, spotId: "monterey" });
    const nine = result.departures.find((d) => d.tourId === "monterey-biologist" && d.time === "09:00");
    assert.equal(nine.placesLeft, 2);
    assert.equal(nine.problem, "Only 2 places are left on this trip.");
    assert.equal(nine.price, null);
  }

  /**
   * An unknown spot id is refused by the runtime before the page runs.
   */
  static async testUnknownSpotIsRefused() {
    await assert.rejects(SiteHarness.call("find_departures", { date: SUMMER_SATURDAY, adults: 2, children: 0, under4s: 0, spotId: "atlantis" }), /Invalid arguments/);
  }

  /**
   * The page shows a badge on each tour card.
   */
  static testCardsShowBadges() {
    const text = SiteHarness.listText("tour-list").join("\n");
    assert.ok(text.includes("Gold ethics badge · Whale SENSE member"));
    assert.ok(text.includes("No ethics badge"));
    assert.ok(text.includes("Season: April to October."));
  }
}

test("each tour's badge follows from its practices", WhaleToursTest.testBadgesFollowThePractices);
test("in November only Monterey runs, gold first", WhaleToursTest.testWinterListsMontereyGoldFirst);
test("the spot filter keeps one spot, ordered gold, silver, none", WhaleToursTest.testSpotFilterAndBadgeOrder);
test("a tour out of season is refused and changes nothing", WhaleToursTest.testOutOfSeasonIsRefused);
test("other people's reservations fill tomorrow's 9 am trip", WhaleToursTest.testSeededPlacesLeft);
test("an unknown spot is refused", WhaleToursTest.testUnknownSpotIsRefused);
test("the tour cards show the badges", WhaleToursTest.testCardsShowBadges);
