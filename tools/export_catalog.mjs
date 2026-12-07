// Writes backend/catalog_seed.json from js/tour-data.js, so the database starts with the same
// tours, spots, species, practices, badges, limits and sample reservations as the page.
// Run it after changing js/tour-data.js:   node tools/export_catalog.mjs
import { writeFileSync } from "node:fs";
import { TourData } from "../js/tour-data.js";

const catalog = {
  tours: TourData.TOURS,
  spots: TourData.SPOTS,
  species: TourData.SPECIES,
  practices: TourData.PRACTICES,
  badges: TourData.BADGES,
  limits: {
    conservationFee: TourData.CONSERVATION_FEE,
    maxPlaces: TourData.MAX_PLACES,
    maxTrips: TourData.MAX_TRIPS,
    bookAheadDays: TourData.BOOK_AHEAD_DAYS,
  },
  sampleReservations: TourData.EXISTING_RESERVATIONS,
};
const target = new URL("../backend/catalog_seed.json", import.meta.url);
writeFileSync(target, JSON.stringify(catalog, null, 2) + "\n");
console.log(`Wrote ${target.pathname}: ${catalog.tours.length} tours, ${catalog.sampleReservations.length} sample reservations.`);
