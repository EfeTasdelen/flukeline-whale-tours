/**
 * Sample traveller ratings and reviews for the demo. Flukeline is a demo site,
 * so these are made up, and the page says so wherever it shows them.
 */
export const DEMO_RATINGS = {
  "stellwagen-naturalist": { score: 4.9, count: 1284, bars: [88, 9, 2, 1, 0] },
  "bay-express": { score: 4.2, count: 2310, bars: [55, 26, 11, 5, 3] },
  "quiet-fluke-sail": { score: 4.7, count: 418, bars: [78, 16, 4, 1, 1] },
  "monterey-biologist": { score: 4.9, count: 862, bars: [90, 8, 1, 1, 0] },
  "monterey-express": { score: 4.3, count: 1576, bars: [58, 25, 10, 4, 3] },
  "husavik-schooner": { score: 4.8, count: 1017, bars: [84, 12, 3, 1, 0] },
  "pico-lookout": { score: 4.8, count: 540, bars: [83, 13, 3, 1, 0] },
};

/** Two sample reviews every tour page shows, marked as samples. */
export const DEMO_REVIEWS = [
  { name: "Maya", trip: "Family trip", stars: 5, text: "The guide knew so much about the whales, and the kids loved spotting them. The crew stopped the engine whenever whales came close." },
  { name: "Tom", trip: "Couple", stars: 5, text: "Calm and never chasing the whales. We watched a mother and calf for twenty minutes. Bring a warm layer, it gets cold out there." },
  { name: "Ines", trip: "Solo traveller", stars: 4, text: "Great trip and clear safety talk. The boat was full, so arrive early for a good spot at the rail." },
];

/**
 * Write a rating as stars, rounded to the nearest half.
 *
 * :param score: the rating out of 5
 * :return: five stars, such as "★★★★★"
 */
export function stars(score) {
  const full = Math.round(score);
  return "★".repeat(full) + "☆".repeat(5 - full);
}
