/**
 * Photo-like placeholder pictures, drawn as SVG: a sky, a textured sea and a
 * subject (a breaching whale, a tail, a boat, a harbour...). They stand in for
 * real photos until Flukeline has its own. Any element with data-photo="<scene>"
 * gets its picture, also when the page adds it later.
 *
 * Real photos (PHOTOS, from Unsplash) cover the drawn scene when they load.
 * Each tour and each spot has its photos in TOUR_PHOTOS and SPOT_PHOTOS.
 */
// Photo-like placeholder scenes drawn as SVG (sky, textured sea, subject).
export const SCENES = {
  breach:  { sky: ["#f4b98a", "#c97b6b", "#4b5d86"], sea: ["#355d7a", "#0d2236"], sun: [0.78, 0.36], subject: "breach" },
  fluke:   { sky: ["#dfe9ef", "#a9c4d6", "#6d93b3"], sea: ["#3f6f8e", "#123049"], sun: [0.2, 0.2], subject: "fluke" },
  boat:    { sky: ["#bcd6e6", "#8fb5cf", "#5c8bb0"], sea: ["#2f6488", "#0f2d47"], sun: [0.85, 0.15], subject: "boat" },
  harbour: { sky: ["#f2c48f", "#e08f6c", "#5a5d84"], sea: ["#4c5f7e", "#1a2840"], sun: [0.3, 0.42], subject: "harbour" },
  iceland: { sky: ["#d9e3ea", "#b2c5d3", "#8aa3b8"], sea: ["#4b6c83", "#1c3346"], sun: [0.7, 0.25], subject: "mountains" },
  azores:  { sky: ["#cfe6f2", "#93c3dd", "#5a9bc4"], sea: ["#21608a", "#0a2b45"], sun: [0.15, 0.18], subject: "volcano" },
  blow:    { sky: ["#c8d3dc", "#98aabb", "#5f7890"], sea: ["#36586f", "#0f2435"], sun: [0.6, 0.2], subject: "blow" },
  dolphins:{ sky: ["#fbd5a5", "#f0a77e", "#7c6e95"], sea: ["#5a6f8c", "#1b2a43"], sun: [0.5, 0.4], subject: "dolphins" },
  hero:    { sky: ["#f6b98a", "#c97b6b", "#3f4f78"], sea: ["#3a5876", "#0b1d30"], sun: [0.72, 0.4], subject: "fluke", x: 880 },
  night:   { sky: ["#3b4a78", "#1d2a4f", "#0b1430"], sea: ["#1b3352", "#050f1f"], sun: [0.75, 0.25], subject: "fluke", moon: true },
};
let photoId = 0;
export function photo(name, seed = 3) {
  const s = SCENES[name]; const id = "p" + (photoId++);
  const [sx, sy] = s.sun; const W = 1200, H = 800, hz = 0.52 * H;
  let subj = "";
  const dark = "#0d1620";
  if (s.subject === "breach") subj = `<g transform="translate(640 ${hz+40})"><path d="M-40 0 C-60 -120 -20 -260 60 -330 C90 -350 110 -330 100 -300 C80 -200 60 -100 50 0 Z" fill="${dark}"/><path d="M60 -330 C40 -300 30 -250 35 -200" stroke="#3a4a58" stroke-width="10" fill="none" opacity=".6"/><path d="M-20 -180 L-110 -150 L-30 -140Z" fill="${dark}"/><ellipse cx="10" cy="5" rx="190" ry="26" fill="#e9f2f7" opacity=".85" filter="url(#${id}b)"/><g fill="#f3f8fb" opacity=".9" filter="url(#${id}b2)">${Array.from({length:26},(_,i)=>`<circle cx="${-160+i*13+((i*37)%23)}" cy="${-20-((i*53)%90)}" r="${3+(i%4)*2}"/>`).join("")}</g></g>`;
  if (s.subject === "fluke") subj = `<g transform="translate(${s.x||600} ${hz+70})"><path d="M0 0 C-5 -60 -10 -110 -15 -140 C-60 -150 -120 -175 -170 -215 C-120 -205 -60 -205 -5 -175 C0 -185 5 -185 10 -175 C65 -205 125 -205 175 -215 C125 -175 65 -150 20 -140 C15 -110 10 -60 10 0Z" fill="${s.moon ? "#05080f" : dark}"/><g fill="#eef5f8" opacity=".75">${Array.from({length:14},(_,i)=>`<rect x="${-150+i*21}" y="${-150+((i*31)%40)}" width="2" height="${18+(i*7)%30}" rx="1"/>`).join("")}</g><ellipse cx="5" cy="4" rx="80" ry="12" fill="#dfeaf0" opacity=".6" filter="url(#${id}b)"/></g>`;
  if (s.subject === "boat") subj = `<g transform="translate(470 ${hz+150})"><path d="M-230 0 L230 0 L200 60 L-200 60Z" fill="#f4f1ea"/><path d="M-200 60 L200 60 L190 75 L-190 75Z" fill="#c0392b"/><rect x="-120" y="-70" width="220" height="70" fill="#ece8df"/><rect x="-100" y="-55" width="180" height="22" fill="#33475a"/><rect x="-60" y="-120" width="110" height="50" fill="#e5e1d6"/><rect x="-45" y="-108" width="80" height="18" fill="#33475a"/><g fill="#22303c">${Array.from({length:18},(_,i)=>`<circle cx="${-190+i*21}" cy="-8" r="6"/><rect x="${-195+i*21}" y="-2" width="10" height="14"/>`).join("")}</g><ellipse cx="0" cy="78" rx="260" ry="14" fill="#e9f1f5" opacity=".5" filter="url(#${id}b)"/></g><g transform="translate(900 ${hz+30})"><path d="M-70 0 C-40 -30 20 -34 70 0Z" fill="${dark}"/><path d="M0 -26 L-6 -55 L14 -28Z" fill="${dark}"/></g>`;
  if (s.subject === "harbour") subj = `<g><path d="M0 ${hz} L1200 ${hz} L1200 ${hz-40} L1100 ${hz-60} L980 ${hz-45} L860 ${hz-70} L700 ${hz-50} L560 ${hz-62} L420 ${hz-40} L300 ${hz-55} L150 ${hz-35} L0 ${hz-50}Z" fill="#2a2f45"/>${Array.from({length:22},(_,i)=>`<rect x="${40+i*52}" y="${hz-55-((i*29)%45)}" width="${26+(i*7)%18}" height="${55+((i*29)%45)}" fill="${["#3a3f5c","#423f5a","#33384f"][i%3]}"/><rect x="${46+i*52}" y="${hz-40-((i*29)%45)}" width="6" height="6" fill="#ffd79a" opacity="${(i%3)?.9:.3}"/>`).join("")}<rect x="980" y="${hz-170}" width="18" height="120" fill="#e8e2d8"/><rect x="976" y="${hz-180}" width="26" height="14" fill="#b43c34"/>${Array.from({length:6},(_,i)=>`<g transform="translate(${180+i*150} ${hz+60+(i%2)*40})"><path d="M-50 0 L50 0 L40 18 L-40 18Z" fill="#efe9df"/><rect x="-2" y="-90" width="3" height="90" fill="#d8d2c8"/></g>`).join("")}</g>`;
  if (s.subject === "mountains") subj = `<path d="M0 ${hz} L120 ${hz-120} L210 ${hz-80} L360 ${hz-230} L470 ${hz-140} L560 ${hz-180} L700 ${hz-60} L820 ${hz-150} L960 ${hz-260} L1080 ${hz-120} L1200 ${hz-170} L1200 ${hz}Z" fill="#53667a"/><path d="M360 ${hz-230} L400 ${hz-190} L380 ${hz-185} L345 ${hz-205}Z M960 ${hz-260} L1010 ${hz-205} L985 ${hz-200} L940 ${hz-230}Z" fill="#f4f7fa"/><g transform="translate(560 ${hz+120})"><path d="M-170 0 L170 0 L150 40 L-150 40Z" fill="#8b5a3c"/><rect x="-5" y="-260" width="8" height="260" fill="#5d3b26"/><path d="M5 -250 L120 -40 L5 -40Z" fill="#efe9dc"/><path d="M-5 -230 L-110 -50 L-5 -50Z" fill="#e6dfd0"/></g>`;
  if (s.subject === "volcano") subj = `<path d="M150 ${hz} L520 ${hz-300} L560 ${hz-310} L600 ${hz-295} L1000 ${hz}Z" fill="#3e5468"/><path d="M520 ${hz-300} L560 ${hz-310} L600 ${hz-295} L585 ${hz-270} L540 ${hz-275}Z" fill="#e9eef2" opacity=".8"/><g transform="translate(860 ${hz+130})"><path d="M-160 0 C-120 -60 60 -80 170 -10 C120 -40 0 -40 -160 0Z" fill="${dark}"/><path d="M100 -40 L120 -100 L135 -38Z" fill="${dark}"/></g>`;
  if (s.subject === "blow") subj = `<g transform="translate(560 ${hz+60})"><path d="M-260 0 C-200 -40 120 -50 260 0 C120 -20 -100 -20 -260 0Z" fill="${dark}"/><g fill="#f5f8fa" filter="url(#${id}b2)" opacity=".85"><ellipse cx="-150" cy="-110" rx="40" ry="100"/><ellipse cx="-160" cy="-200" rx="70" ry="50"/></g></g>`;
  if (s.subject === "dolphins") subj = `<g fill="${dark}">${[[380,40],[560,10],[760,50]].map(([x,y],i)=>`<g transform="translate(${x} ${hz+y}) rotate(${-20+i*12})"><path d="M-90 0 C-60 -50 40 -55 90 -5 C40 -25 -40 -20 -90 0Z"/><path d="M-10 -40 L5 -75 L20 -42Z"/></g>`).join("")}</g>`;
  return `<svg class="ph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[2]}"/><stop offset=".6" stop-color="${s.sky[1]}"/><stop offset="1" stop-color="${s.sky[0]}"/></linearGradient>
<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sea[0]}"/><stop offset="1" stop-color="${s.sea[1]}"/></linearGradient>
<radialGradient id="${id}g" cx="${sx}" cy="${sy}" r=".55"><stop offset="0" stop-color="#fff6dc" stop-opacity="${s.moon?.5:.95}"/><stop offset=".08" stop-color="#ffe7b8" stop-opacity=".7"/><stop offset=".4" stop-color="#ffd9a0" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.18"/></filter>
<filter id="${id}c"><feTurbulence type="fractalNoise" baseFrequency=".003 .012" numOctaves="4" seed="${seed+4}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.35"/></filter>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .07 0"/></filter>
<filter id="${id}b"><feGaussianBlur stdDeviation="8"/></filter><filter id="${id}b2"><feGaussianBlur stdDeviation="4"/></filter>
<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff2d6" stop-opacity="0"/></linearGradient>
</defs>
<rect width="${W}" height="${hz}" fill="url(#${id}s)"/>
<rect width="${W}" height="${hz}" filter="url(#${id}c)" opacity=".5"/>
<rect width="${W}" height="${H}" fill="url(#${id}g)"/>
<rect y="${hz}" width="${W}" height="${H-hz}" fill="url(#${id}w)"/>
<rect x="${sx*W-60}" y="${hz}" width="120" height="${H-hz}" fill="url(#${id}r)" filter="url(#${id}b)"/>
<rect y="${hz}" width="${W}" height="${H-hz}" filter="url(#${id}t)" opacity=".55"/>
${subj}
<rect width="${W}" height="${H}" filter="url(#${id}n)"/>
<rect width="${W}" height="${H}" fill="url(#${id}g)" opacity=".35"/>
</svg>`;
}

/** Free photos from Unsplash (unsplash.com/license), shown from Unsplash's servers.
 *  Each has a drawn scene underneath, which stays if the photo cannot load (offline). */
export const PHOTOS = {
  "hero": { id: "1761056214818-4bd28d8a6a25", by: "Francesco Ungaro", scene: "hero", alt: "A humpback whale's tail rising from the sea, with mountains behind" },
  "breach": { id: "1568430462989-44163eb1752f", by: "Todd Cravens", scene: "breach", alt: "A humpback whale breaching" },
  "watchers": { id: "1683472367383-01e91afe93d1", by: "Kevin Wang", scene: "boat", alt: "Passengers on a boat watching a whale" },
  "tail-sun": { id: "1558028976-ffe9a675a805", by: "Andrew Bain", scene: "fluke", alt: "A whale's tail above the water" },
  "feeding": { id: "1761663561824-d974ef12920f", by: "Elisa Stone", scene: "breach", alt: "Humpback whales feeding at the surface" },
  "ptown": { id: "1646569278919-b5c6e4f9a55c", by: "Ruth H Curtis", scene: "harbour", alt: "Provincetown seen from the water" },
  "big-boat": { id: "1657984543088-6503dcdd897b", by: "Simon Hurry", scene: "boat", alt: "A tour boat full of passengers" },
  "boat-mtn": { id: "1786108826375-62326729428f", by: "Winston Chen", scene: "boat", alt: "A tour boat cruising near mountains" },
  "two-tails": { id: "1786108826018-af18763b11a4", by: "Winston Chen", scene: "fluke", alt: "Two whale tails in the sea" },
  "pier-boat": { id: "1675974240308-73267bba0765", by: "Andrew Castillo", scene: "harbour", alt: "A boat docked at a pier" },
  "phone-whale": { id: "1785015022340-1fed439299d7", by: "Allison McCullough", scene: "boat", alt: "A tourist photographing a whale from a boat" },
  "tail-blue": { id: "1450045439515-ff27c2f2e6b1", by: "Abigail Lynn", scene: "fluke", alt: "A humpback whale's tail in deep blue water" },
  "tail-mist": { id: "1520646924857-261be3037bc7", by: "Iswanto Arif", scene: "fluke", alt: "A whale's tail near misty mountains" },
  "lighthouse": { id: "1761502127465-55ce12b1add9", by: "ersma", scene: "harbour", alt: "A white lighthouse on a grassy hill" },
  "calm-bay": { id: "1761502127414-61b18193cc58", by: "ersma", scene: "harbour", alt: "A lighthouse on the horizon over calm water" },
  "tail-bw": { id: "1570913179118-f3d24be1d1f7", by: "Thomas Lipke", scene: "fluke", alt: "A whale's tail in black and white" },
  "blow": { id: "1796365965622-a71622ac4128", by: "Ryan Farnes", scene: "blow", alt: "A whale blowing a spray of water" },
  "tail-monterey": { id: "1602265133556-dcc08d51340c", by: "Mike Doherty", scene: "fluke", alt: "A whale's tail on a blue sea" },
  "big-sur": { id: "1631758715445-e1ae985efc3c", by: "Brynn Pedrick", scene: "harbour", alt: "The coast seen from a cliff" },
  "jump": { id: "1719931294847-6bd00421d3bf", by: "Gabrielle Polita", scene: "breach", alt: "A humpback whale jumping out of the water" },
  "dolphins": { id: "1580072624564-1fe6b660b7e2", by: "Jonas Von Werne", scene: "dolphins", alt: "Two dolphins at the surface" },
  "fast-boat": { id: "1544070555-a19fbf2277ac", by: "Sandra Seitamaa", scene: "boat", alt: "A fast boat crossing the sea" },
  "dolphin-pod": { id: "1515939483462-f227183fb55f", by: "Ishan @seefromthesky", scene: "dolphins", alt: "A pod of dolphins from above" },
  "tail-spray": { id: "1759711373014-efbe34dfa4a7", by: "James Lee", scene: "fluke", alt: "A whale's tail splashing into the sea" },
  "monterey": { id: "1757715628829-34cd468203b6", by: "Rodrigo Kammer", scene: "harbour", alt: "A coastal town along the ocean" },
  "schooner": { id: "1705083994474-bf921dcef567", by: "Misha Martin", scene: "iceland", alt: "A sailing schooner with passengers" },
  "masts": { id: "1666211146876-1396582a8349", by: "Job Savelsberg", scene: "iceland", alt: "Schooners in a harbour below a mountain" },
  "husavik": { id: "1578222288827-a9a8c641c353", by: "Maarten Wijnants", scene: "iceland", alt: "Húsavík harbour and church" },
  "tail-north": { id: "1761056214771-cc9efc5c7f83", by: "Francesco Ungaro", scene: "fluke", alt: "A whale's tail diving, with mountains behind" },
  "harbour-is": { id: "1629927367401-5fccae3f53b3", by: "Freysteinn G. Jonsson", scene: "iceland", alt: "A boat in an Icelandic harbour" },
  "pico": { id: "1693576882516-32a1823396ea", by: "Nadia Cammelli", scene: "azores", alt: "Pico mountain over the sea" },
  "pico-cloud": { id: "1705332964996-96bb930ab3d2", by: "Diogo Ferrer", scene: "azores", alt: "Pico mountain above the clouds" },
  "spout": { id: "1761209620901-82e5673f55da", by: "Hannah Reding", scene: "blow", alt: "A whale spouting under a blue sky" },
  "hiker": { id: "1783197288016-ca1cb6279be5", by: "Rafael Peier", scene: "azores", alt: "A lookout on a volcanic slope above the ocean" },
  "tail-close": { id: "1736015827279-1fe69a522397", by: "Zac Bowling", scene: "fluke", alt: "A whale's tail out of the water" },
};

/** The scenes of each tour: the first is its card picture, the rest its gallery. */
export const TOUR_PHOTOS = {
  "stellwagen-naturalist": ["breach", "watchers", "tail-sun", "feeding", "ptown"],
  "bay-express": ["big-boat", "boat-mtn", "two-tails", "pier-boat", "phone-whale"],
  "quiet-fluke-sail": ["tail-blue", "tail-mist", "lighthouse", "calm-bay", "tail-bw"],
  "monterey-biologist": ["blow", "tail-monterey", "big-sur", "jump", "dolphins"],
  "monterey-express": ["fast-boat", "dolphin-pod", "tail-spray", "monterey", "tail-monterey"],
  "husavik-schooner": ["schooner", "masts", "husavik", "tail-north", "harbour-is"],
  "pico-lookout": ["pico", "pico-cloud", "spout", "hiker", "tail-close"],
};

/** The picture of each watching spot. */
export const SPOT_PHOTOS = { "cape-cod": "ptown", monterey: "monterey", husavik: "husavik", azores: "pico" };

/**
 * Draw the picture into every element that asks for one and has none yet.
 *
 * :param root: the element or document to look in
 */
export function fillPhotos(root) {
  for (const el of root.querySelectorAll("[data-photo]:not([data-drawn])")) {
    const real = PHOTOS[el.dataset.photo];
    const scene = real ? real.scene : el.dataset.photo;
    if (!SCENES[scene]) continue;
    el.dataset.drawn = "";
    el.insertAdjacentHTML("afterbegin", photo(scene, (photoId * 7) % 50 + 2));
    if (!real) continue;
    const big = el.classList.contains("hero-photo") || el.classList.contains("gallery-photo");
    const base = `https://images.unsplash.com/photo-${real.id}?auto=format&fit=crop&q=70`;
    const img = document.createElement("img");
    img.className = "real-photo";
    img.alt = el.getAttribute("aria-hidden") === "true" || el.tagName === "BUTTON" ? "" : real.alt;
    img.loading = el.classList.contains("hero-photo") ? "eager" : "lazy";
    img.decoding = "async";
    img.src = `${base}&w=${big ? 1600 : 800}`;
    img.srcset = big ? `${base}&w=900 900w, ${base}&w=1600 1600w, ${base}&w=2400 2400w` : `${base}&w=480 480w, ${base}&w=800 800w, ${base}&w=1200 1200w`;
    img.sizes = big ? "100vw" : "(max-width: 600px) 100vw, 400px";
    img.title = `Photo: ${real.by} on Unsplash`;
    // Offline, or if Unsplash refuses the photo, the drawn scene stays.
    img.addEventListener("error", () => img.remove());
    el.append(img);
  }
}

/**
 * The photographers of some photos, for a credit line.
 *
 * :param keys: the photo keys
 * :return: their names, each once
 */
export function creditsFor(keys) {
  return [...new Set(keys.map((key) => PHOTOS[key]?.by).filter(Boolean))];
}

if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
  fillPhotos(document);
  const watcher = new MutationObserver(() => fillPhotos(document));
  watcher.observe(document.documentElement, { childList: true, subtree: true });
}
