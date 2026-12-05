/**
 * Flukeline's whale-watching tours, run by partner operators at Deepwatch's
 * watching spots, with each tour's ethics practices, the booking limits, the
 * conservation fee and existing reservations. All of it is sample data.
 *
 * Prices are whole US cents. policies.html repeats the conservation fee, the
 * booking limits, the ethics badges and the age limits, so change both together.
 */
export class TourData {
  /**
   * The tours. days holds getUTCDay() numbers (0 is Sunday), listed from
   * Monday, because the page describes them in that order. times are "HH:MM".
   * places is how many adults and children one departure takes.
   */
  static TOURS = [
    {
      id: "stellwagen-naturalist",
      name: "Stellwagen Bank Naturalist Cruise",
      spotId: "cape-cod",
      operator: "Outer Cape Whale Co.",
      departsFrom: "MacMillan Pier, Provincetown",
      kind: "boat",
      vessel: "Sea Lark",
      minutes: 210,
      months: [4, 5, 6, 7, 8, 9, 10],
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["09:00", "13:30"],
      places: 40,
      adultPrice: 7200,
      childPrice: 4200,
      minAge: 0,
      dogsWelcome: false,
      species: ["humpback", "fin", "minke", "right"],
      practices: ["distance", "slow", "time", "naturalist", "noSwim", "science"],
      certification: "Whale SENSE member",
      highlights: ["A naturalist from a whale research group on every trip", "Humpbacks feeding on Stellwagen Bank", "Photo IDs go to the humpback catalogue"],
      access: "Step-free boarding by ramp at the pier, with space for two wheelchairs and an accessible toilet.",
    },
    {
      id: "bay-express",
      name: "Bay Express Whale Watch",
      spotId: "cape-cod",
      operator: "Harborline Fast Cats",
      departsFrom: "MacMillan Pier, Provincetown",
      kind: "boat",
      vessel: "Velocity",
      minutes: 150,
      months: [5, 6, 7, 8, 9, 10],
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["10:00", "14:30"],
      places: 60,
      adultPrice: 5900,
      childPrice: 3500,
      minAge: 0,
      dogsWelcome: false,
      species: ["humpback", "fin", "minke"],
      practices: ["distance", "noSwim"],
      certification: "",
      highlights: ["Fast catamaran, so more time at sea", "Snack bar on board", "Free trip again if you see no whales"],
      access: "Step-free boarding by ramp. Wheelchairs fit on the main deck only.",
    },
    {
      id: "quiet-fluke-sail",
      name: "Quiet Fluke Sail",
      spotId: "cape-cod",
      operator: "Wellfleet Sail & Whale",
      departsFrom: "Town Pier, Wellfleet",
      kind: "boat",
      vessel: "Tern",
      minutes: 240,
      months: [6, 7, 8, 9],
      days: [6, 0],
      times: ["08:30"],
      places: 12,
      adultPrice: 9500,
      childPrice: 6000,
      minAge: 8,
      dogsWelcome: false,
      species: ["humpback", "minke"],
      practices: ["distance", "slow", "time", "noSwim"],
      certification: "",
      highlights: ["Under sail, with the engine off near whales", "Twelve guests at most", "Lunch and hot drinks on board"],
      access: "Climb down three steps from the pier with a hand from the crew. Wheelchairs can't board.",
    },
    {
      id: "monterey-biologist",
      name: "Monterey Canyon Biologist Trip",
      spotId: "monterey",
      operator: "Canyon Edge Ocean Tours",
      departsFrom: "Fisherman's Wharf, Monterey",
      kind: "boat",
      vessel: "Petrel",
      minutes: 180,
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["09:00", "13:00"],
      places: 30,
      adultPrice: 6500,
      childPrice: 4500,
      minAge: 0,
      dogsWelcome: false,
      species: ["humpback", "blue", "gray", "orca"],
      practices: ["distance", "slow", "time", "naturalist", "noSwim", "science"],
      certification: "Whale SENSE member",
      highlights: ["A marine biologist narrates every trip", "Gray whales in winter, blues and humpbacks in summer", "Hydrophone to hear the whales"],
      access: "Step-free boarding by ramp, with space for one wheelchair.",
    },
    {
      id: "monterey-express",
      name: "Monterey Express Whale Run",
      spotId: "monterey",
      operator: "Coastline Jetboats",
      departsFrom: "Municipal Wharf 2, Monterey",
      kind: "boat",
      vessel: "Riptide",
      minutes: 120,
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["11:00", "15:00"],
      places: 24,
      adultPrice: 5500,
      childPrice: 4000,
      minAge: 6,
      dogsWelcome: false,
      species: ["humpback", "gray"],
      practices: ["distance", "noSwim", "time"],
      certification: "",
      highlights: ["Two hours on a fast jet boat", "Splash jackets provided", "Sightings reported live by spotter planes"],
      access: "Climb two steps into the boat. Wheelchairs can't board.",
    },
    {
      id: "husavik-schooner",
      name: "Skjálfandi Oak Schooner",
      spotId: "husavik",
      operator: "Norðurljós Sailing",
      departsFrom: "Old Harbour, Húsavík",
      kind: "boat",
      vessel: "Svala",
      minutes: 180,
      months: [5, 6, 7, 8, 9],
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["10:00", "14:00"],
      places: 20,
      adultPrice: 11000,
      childPrice: 5500,
      minAge: 0,
      dogsWelcome: false,
      species: ["humpback", "minke", "blue"],
      practices: ["distance", "slow", "time", "naturalist", "noSwim"],
      certification: "Signed the IceWhale code of conduct",
      highlights: ["A restored oak schooner, sails up when the wind allows", "Warm overalls and cinnamon buns", "Puffins on the way out"],
      access: "Board up a short gangway with a rail. Wheelchairs can't board.",
    },
    {
      id: "pico-lookout",
      name: "Pico Lookout Whale Trip",
      spotId: "azores",
      operator: "Vigia Azul",
      departsFrom: "Lajes do Pico harbour",
      kind: "boat",
      vessel: "Cagarro",
      minutes: 180,
      months: [4, 5, 6, 7, 8, 9, 10],
      days: [1, 2, 3, 4, 5, 6],
      times: ["09:30", "14:00"],
      places: 12,
      adultPrice: 8500,
      childPrice: 6000,
      minAge: 6,
      dogsWelcome: false,
      species: ["sperm", "blue", "fin"],
      practices: ["distance", "slow", "time", "naturalist", "noSwim", "science"],
      certification: "Licensed by the Azores government",
      highlights: ["A lookout on the cliffs guides the boat to the whales", "Sperm whales all season", "Small rigid boat, twelve guests"],
      access: "Climb into a rigid inflatable from the slipway. Wheelchairs can't board.",
    },
  ];

  /**
   * The good practices an ethics badge counts. A tour lists the keys it follows.
   */
  static PRACTICES = {
    distance: "Keeps the legal distance from whales (100 m, and 500 yards from North Atlantic right whales)",
    slow: "Slows to 10 knots or less near whales",
    time: "Stays no more than 30 minutes with one group of whales",
    naturalist: "A naturalist or biologist on every trip",
    noSwim: "Never puts guests in the water with whales",
    science: "Shares its sightings and photo IDs with researchers",
  };

  /**
   * The ethics badges, best first. A tour gets the first badge whose minimum number
   * of practices it meets.
   */
  static BADGES = [
    { id: "gold", label: "Gold ethics badge", minPractices: 6 },
    { id: "silver", label: "Silver ethics badge", minPractices: 4 },
    { id: "none", label: "No ethics badge", minPractices: 0 },
  ];

  /**
   * The whale-watching spots the tours run from, by the ids Deepwatch uses.
   */
  static SPOTS = {
    "cape-cod": { name: "Cape Cod Bay", country: "Massachusetts (USA)" },
    monterey: { name: "Monterey Bay", country: "California (USA)" },
    husavik: { name: "Húsavík", country: "Iceland" },
    azores: { name: "Pico and Faial", country: "Azores (Portugal)" },
  };

  /** The species names, by the ids Deepwatch uses. */
  static SPECIES = {
    humpback: "Humpback whale",
    fin: "Fin whale",
    minke: "Minke whale",
    right: "North Atlantic right whale",
    blue: "Blue whale",
    gray: "Gray whale",
    orca: "Orca",
    sperm: "Sperm whale",
  };

  /** The marine conservation fee, per passenger aged 4 and over, on every trip. */
  static CONSERVATION_FEE = 200;

  /**
   * Find a tour's ethics badge from the practices it follows.
   *
   * :param tour: the tour
   * :return: the badge, with its id and label
   */
  static badgeOf(tour) {
    for (const badge of TourData.BADGES) {
      if (tour.practices.length >= badge.minPractices) return badge;
    }
    return TourData.BADGES[TourData.BADGES.length - 1];
  }

  /** The most places one reservation can take on one departure. */
  static MAX_PLACES = 8;

  /** The most trips in the basket and in one reservation. */
  static MAX_TRIPS = 4;

  /** The furthest date visitors can book, in days from today, so next summer is bookable. The nearest is tomorrow. */
  static BOOK_AHEAD_DAYS = 300;

  /**
   * Reservations other visitors have made. Each trip runs on the first date,
   * at least fromToday days from today, on which its tour runs. So the
   * reservations move with the date and always land on a running day.
   */
  static EXISTING_RESERVATIONS = [
    { code: "FL-3MVK", firstName: "Elsie", lastName: "Thorne",
      trips: [{ tourId: "monterey-biologist", fromToday: 1, time: "09:00", adults: 2, children: 2, under4s: 0 }] },
    { code: "FL-8RPD", firstName: "Hugo", lastName: "Brandt",
      trips: [{ tourId: "monterey-biologist", fromToday: 1, time: "09:00", adults: 8, children: 0, under4s: 0 }] },
    { code: "FL-W7NB", firstName: "Colm", lastName: "Doyle",
      trips: [{ tourId: "monterey-biologist", fromToday: 1, time: "09:00", adults: 8, children: 0, under4s: 0 }] },
    { code: "FL-5JXT", firstName: "Ines", lastName: "Moreau",
      trips: [{ tourId: "monterey-biologist", fromToday: 1, time: "09:00", adults: 6, children: 2, under4s: 0 }] },
    { code: "FL-Q2LA", firstName: "Ana", lastName: "Silva",
      trips: [{ tourId: "monterey-biologist", fromToday: 1, time: "13:00", adults: 8, children: 0, under4s: 0 }] },
    { code: "FL-K2HC", firstName: "Rami", lastName: "Osei",
      trips: [{ tourId: "monterey-express", fromToday: 0, time: "15:00", adults: 2, children: 0, under4s: 0 }] },
    { code: "FL-T6FY", firstName: "Tess", lastName: "Lindqvist",
      trips: [
        { tourId: "quiet-fluke-sail", fromToday: 200, time: "08:30", adults: 2, children: 0, under4s: 0 },
        { tourId: "stellwagen-naturalist", fromToday: 200, time: "09:00", adults: 2, children: 0, under4s: 0 },
      ] },
    { code: "FL-B9QS", firstName: "Ezra", lastName: "Kahale",
      trips: [{ tourId: "quiet-fluke-sail", fromToday: 200, time: "08:30", adults: 8, children: 0, under4s: 0 }] },
  ];

  /**
   * Find a tour by its id.
   *
   * :param list: TOURS
   * :param id: the id to look for
   * :return: the matching item, or null
   */
  static findById(list, id) {
    for (const item of list) {
      if (item.id === id) return item;
    }
    return null;
  }
}
