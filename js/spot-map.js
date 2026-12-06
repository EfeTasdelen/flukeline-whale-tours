import { TourData } from "./tour-data.js";

/**
 * The map at the top of the page: Flukeline's four watching spots on the North
 * Atlantic and Pacific coasts, each pin in the colour of the best ethics badge
 * among its tours. Picking a pin chooses that spot in the "Find a tour" search.
 *
 * It is a real map: Leaflet (vendor/leaflet, loaded by index.html) with Esri's
 * satellite imagery and place names, which can be dragged and zoomed. When
 * Leaflet or the imagery is not there, it falls back to a drawn chart: the
 * coastlines from data/land.json (Natural Earth, public domain) as SVG.
 */
export class SpotMap {
  /** Where each spot is, by the spot ids in TourData.SPOTS. */
  static PLACES = {
    monterey: { lat: 36.8, lon: -121.95, side: "right" },
    "cape-cod": { lat: 41.95, lon: -70.3, side: "up" },
    husavik: { lat: 66.05, lon: -17.35, side: "left" },
    azores: { lat: 38.5, lon: -28.5, side: "right" },
  };

  /** The part of the world the map shows: west, east, south and north edges in degrees. */
  static VIEW = { west: -130, east: 6, south: 22, north: 71 };

  /** The map's width in SVG units; its height follows from the view. */
  static WIDTH = 1000;

  /**
   * Mercator projection of a point into the map's SVG units.
   *
   * :param lon: longitude in degrees
   * :param lat: latitude in degrees
   * :return: [x, y]
   */
  static project(lon, lat) {
    const v = SpotMap.VIEW;
    const merc = (deg) => Math.log(Math.tan(Math.PI / 4 + (deg * Math.PI) / 360));
    const scale = SpotMap.WIDTH / (v.east - v.west);
    const x = (lon - v.west) * scale;
    const y = ((merc(v.north) - merc(lat)) * 180) / Math.PI * scale;
    return [x, y];
  }

  /** The map's height in SVG units. */
  static height() {
    return SpotMap.project(SpotMap.VIEW.west, SpotMap.VIEW.south)[1];
  }

  /**
   * Sum up one spot's tours: how many, the best badge, and the months they run.
   *
   * :param spotId: the spot id
   * :return: count, badge (gold, silver or none) and a short season text
   */
  static summary(spotId) {
    const tours = TourData.TOURS.filter((tour) => tour.spotId === spotId);
    const rank = (tour) => TourData.BADGES.indexOf(TourData.badgeOf(tour));
    const best = tours.length ? TourData.BADGES[Math.min(...tours.map(rank))] : TourData.BADGES.at(-1);
    const months = [...new Set(tours.flatMap((tour) => tour.months))].sort((a, b) => a - b);
    const short = (m) => new Date(Date.UTC(2026, m - 1, 1)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    const season = months.length === 12 ? "all year" : months.length ? `${short(months[0])}–${short(months.at(-1))}` : "";
    return { count: tours.length, badge: best.id, season };
  }

  /**
   * Draw the map into its element and connect the pins to the search.
   *
   * :param doc: the page's document
   */
  static async start(doc) {
    const box = doc.getElementById("spot-map");
    if (!box) return;
    box.style.aspectRatio = `${SpotMap.WIDTH} / ${SpotMap.height()}`;
    if (globalThis.L && typeof globalThis.L.map === "function") {
      try {
        SpotMap.startReal(doc, box, globalThis.L);
        return;
      } catch (error) {
        console.warn("The real map could not start, so a drawn one is shown", error);
        box.replaceChildren();
      }
    }
    await SpotMap.startDrawn(doc, box);
  }

  /**
   * Build one spot's pin: a button with a coloured dot and a label.
   *
   * :param doc: the page's document
   * :param spotId: the spot id
   * :param place: lat, lon and side of the label
   * :return: the button, or null for an unknown spot
   */
  static pin(doc, spotId, place) {
    const spot = TourData.SPOTS[spotId];
    if (!spot) return null;
    const info = SpotMap.summary(spotId);
    const pin = doc.createElement("button");
    pin.type = "button";
    pin.className = `map-pin map-pin-${info.badge} map-pin-${place.side}`;
    pin.dataset.spot = spotId;
    const tours = `${info.count} ${info.count === 1 ? "tour" : "tours"}`;
    pin.setAttribute("aria-label", `${spot.name}: ${tours}, ${info.season}. Show its tours.`);
    const dot = doc.createElement("span");
    dot.className = "map-dot";
    const label = doc.createElement("span");
    label.className = "map-label";
    const name = doc.createElement("strong");
    name.textContent = spot.name;
    const meta = doc.createElement("span");
    meta.textContent = `${tours} · ${info.season}`;
    label.append(name, meta);
    pin.append(dot, label);
    pin.addEventListener("click", () => SpotMap.choose(doc, spotId));
    return pin;
  }

  /**
   * The real map: satellite imagery with place names, and the four pins.
   *
   * :param doc: the page's document
   * :param box: the map's element
   * :param L: Leaflet
   */
  static startReal(doc, box, L) {
    box.classList.add("spot-map-real");
    const map = L.map(box, {
      zoomSnap: 0.25,
      minZoom: 2,
      maxZoom: 11,
      scrollWheelZoom: false,
      worldCopyJump: true,
      maxBounds: [[-80, -400], [85, 400]],
    });
    map.attributionControl.setPrefix(false);
    // Markers are drawn only once the map has a view, so it gets one before they are added.
    map.setView([50, -60], 2);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
      maxZoom: 18,
      className: "tiles-photo",
    }).addTo(map);
    // Country borders and place names, kept faint over the imagery.
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 18,
      opacity: 0.6,
      className: "tiles-labels",
    }).addTo(map);

    // Drawn coastlines under the imagery, so the map still shows land while the
    // imagery loads, or when it can't load at all (offline).
    map.createPane("drawnLand").style.zIndex = 150;
    fetch(new URL("../data/land.json", import.meta.url))
      .then((response) => (response.ok ? response.json() : []))
      .then((rings) => {
        const shapes = rings.map((ring) => [ring.map(([lon, lat]) => [lat, lon])]);   // one polygon per ring
        L.polygon(shapes, { pane: "drawnLand", interactive: false, color: "#2bb3a0", weight: 1, opacity: 0.6,
          fillColor: "#0f3a5c", fillOpacity: 1 }).addTo(map);
      })
      .catch(() => {});

    const points = [];
    for (const [spotId, place] of Object.entries(SpotMap.PLACES)) {
      const pin = SpotMap.pin(doc, spotId, place);
      if (!pin) continue;
      const marker = L.marker([place.lat, place.lon], {
        icon: L.divIcon({ className: "spot-marker", html: "", iconSize: [0, 0] }),
        keyboard: false,
        riseOnHover: true,
      }).addTo(map);
      const holder = marker.getElement();
      holder.removeAttribute("tabindex");
      holder.removeAttribute("role");
      holder.append(pin);
      L.DomEvent.disableClickPropagation(pin);
      points.push([place.lat, place.lon]);
    }

    // Show all four spots, with room for their labels. The map may start in a hidden
    // view, so it fits again whenever its size changes, until the visitor moves it.
    let moved = false;
    const fit = () => {
      if (!box.clientWidth || moved) return;
      map.invalidateSize();
      map.fitBounds(points, { paddingTopLeft: [70, 70], paddingBottomRight: [150, 40], animate: false });
    };
    fit();
    map.on("dragstart zoomstart", (event) => {
      if (event.originalEvent || event.type === "dragstart") moved = true;
    });
    map.getContainer().addEventListener("wheel", () => { moved = true; }, { passive: true });
    for (const button of box.querySelectorAll(".leaflet-control-zoom a")) {
      button.addEventListener("click", () => { moved = true; });
    }
    if (typeof ResizeObserver === "function") new ResizeObserver(fit).observe(box);
    SpotMap.map = map;
  }

  /**
   * The drawn chart, used when the real map can't load.
   *
   * :param doc: the page's document
   * :param box: the map's element
   */
  static async startDrawn(doc, box) {
    const width = SpotMap.WIDTH;
    const height = SpotMap.height();
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    box.append(svg);

    // Faint lines of latitude and longitude, like a sea chart.
    const grid = doc.createElementNS(svgNS, "path");
    let d = "";
    for (let lat = 30; lat <= 60; lat += 10) {
      const [x0, y] = SpotMap.project(SpotMap.VIEW.west, lat);
      d += `M${x0} ${y}H${width}`;
    }
    for (let lon = -120; lon <= -10; lon += 20) {
      const [x] = SpotMap.project(lon, 0);
      d += `M${x} 0V${height}`;
    }
    grid.setAttribute("d", d);
    grid.setAttribute("class", "map-grid");
    svg.append(grid);

    // The pins come first, so they work even if the coastlines cannot load.
    for (const [spotId, place] of Object.entries(SpotMap.PLACES)) {
      const pin = SpotMap.pin(doc, spotId, place);
      if (!pin) continue;
      const [x, y] = SpotMap.project(place.lon, place.lat);
      pin.style.left = `${(x / width) * 100}%`;
      pin.style.top = `${(y / height) * 100}%`;
      box.append(pin);
    }

    try {
      const response = await fetch(new URL("../data/land.json", import.meta.url));
      if (!response.ok) return;
      const rings = await response.json();
      let land = "";
      for (const ring of rings) {
        land += ring.map(([lon, lat], i) => {
          const [x, y] = SpotMap.project(lon, Math.max(-85, Math.min(85, lat)));
          return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
        }).join("") + "Z";
      }
      const path = doc.createElementNS(svgNS, "path");
      path.setAttribute("d", land);
      path.setAttribute("class", "map-land");
      svg.append(path);
    } catch (error) {
      // The pins still work on a plain sea.
      console.warn("The map's coastlines could not load", error);
    }
  }

  /**
   * Choose a spot in the "Find a tour" search and take the visitor there.
   *
   * :param doc: the page's document
   * :param spotId: the spot id
   */
  static choose(doc, spotId) {
    const select = doc.getElementById("find-spot");
    if (select) {
      select.value = spotId;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    for (const pin of doc.querySelectorAll(".map-pin")) {
      pin.setAttribute("aria-pressed", String(pin.dataset.spot === spotId));
    }
    doc.getElementById("find")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const date = doc.getElementById("find-date");
    if (date) setTimeout(() => date.focus({ preventScroll: true }), 400);
  }
}

SpotMap.start(document);
