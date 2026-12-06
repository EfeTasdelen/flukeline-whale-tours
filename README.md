# Flukeline Whale Tours

A whale-watching tour booking site with its own agent, built as the second site of
Deepwatch's agent chain: **Deepwatch (plan) → Flukeline (go)**. It lists seven sample
tours by made-up operators at four of Deepwatch's watching spots (Cape Cod Bay, Monterey
Bay, Húsavík, Pico and Faial in the Azores). Every tour carries an **ethics badge**.

All operators, tours, prices and reservations are sample data. Nothing is reserved or
charged, and reservations live in the page (or the booking window) until it is reloaded.

It is adapted from the challenge's `harbor_tours_agentified` example
([agentic-web](https://github.com/cognizant-ai-labs/agentic-web), Apache 2.0): the basket,
reservation, cancel, bridge and booking-window code come from there. `runtime/` is a copy
of Deepwatch's own `runtime/` (license in `runtime/LICENSE.txt`); the example's license is in
`LICENSE-agentic-web-example.txt`.

## Run it

Flukeline is a separate company from Deepwatch, so it has **its own server and its own AI key**
(`backend/`, FastAPI). Visitors never add a key: the settings panel is hidden and the server
pays for the model.

Once (Windows):

```shell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy backend\.env.example backend\.env      # then put a free Groq key after GROQ_API_KEY=
```

Then double-click `start.bat`: Flukeline opens on http://127.0.0.1:5530. `backend/.env` is
never committed.

Without `.venv` or a key, the site still runs (`start.bat` falls back to
`python tools/serve.py 5530`), but its own chat cannot answer.

**Deepwatch** (the whale guide that sends visitors here) lives in its own repository,
[Volkansari3/whale-guide](https://github.com/Volkansari3/whale-guide), and runs on
http://localhost:5520. Start both to try the chain.

When Deepwatch's guide asks Flukeline, Flukeline's agent runs in the visitor's browser on
Deepwatch's model (the calling site pays, as the challenge's runtime does it). Flukeline's
key pays for chats on Flukeline's own page.

The two sites use different host names (`localhost` and `127.0.0.1`) on purpose: on one
host name the runtime's saved settings would be shared between them.

## Database

With the server running, tours and reservations live in SQLite: `backend/flukeline.db`,
made on first start from `backend/schema.sql` (never committed; delete it to start over).

- The catalog (tours, spots, species, practices, badges, limits) is filled from
  `backend/catalog_seed.json`. After changing `js/tour-data.js`, run
  `node tools/export_catalog.mjs`; the server rebuilds the catalog on its next start.
- Reservations made on the page, by the assistant or through Deepwatch's booking window
  are saved there, so they survive a refresh and a restart, and places taken by everyone
  count on every departure. Any reservation can be looked up or cancelled by code and last name.
- The API (`backend/data_api.py`, docs at `/api/docs`): `GET /api/catalog`, `GET /api/places`,
  `POST /api/reservations`, `POST /api/reservations/lookup`, `POST /api/reservations/cancel`.

Without the server (`tools/serve.py`), the page uses `js/tour-data.js` and keeps
reservations in memory, as before.

## Ethics badges

Each tour lists which of six practices it follows: keeps the legal distance (500 yards
from right whales), slows to 10 knots near whales, stays at most 30 minutes with one
group, a naturalist on board, never puts guests in the water with whales, shares
sightings with researchers. All 6 earn **gold**, 4 or 5 **silver**, fewer **no badge**
(`TourData.badgeOf` in `js/tour-data.js`). `find_departures` lists gold tours first.

| Tour | Spot | Badge | Season |
|---|---|---|---|
| Stellwagen Bank Naturalist Cruise | Cape Cod Bay | Gold | Apr–Oct |
| Bay Express Whale Watch | Cape Cod Bay | None | May–Oct |
| Quiet Fluke Sail | Cape Cod Bay | Silver | Jun–Sep, weekends |
| Monterey Canyon Biologist Trip | Monterey Bay | Gold | All year |
| Monterey Express Whale Run | Monterey Bay | None | All year |
| Skjálfandi Oak Schooner | Húsavík | Silver | May–Sep |
| Pico Lookout Whale Trip | Pico and Faial | Gold | Apr–Oct |

Spot ids and species ids are the ones Deepwatch uses (`cape-cod`, `humpback`, ...).
Online booking opens 300 days ahead, so next summer's Cape Cod tours can be tried now.

## The chain with Deepwatch, step by step

1. The visitor asks Deepwatch's Guide for a trip. The Guide suggests a species and a
   spot rated good (its Trip Planner reads Deepwatch's spot ethics ratings).
2. Before contacting Flukeline, the Guide says what it will send (spot, date, party)
   and the runtime shows a **consent card**: "Contact Flukeline Whale Tours on your
   behalf?", with the host `127.0.0.1:5530` and the request text. Nothing reaches
   Flukeline before **Allow**.
3. Flukeline's network then runs in the visitor's browser, on Deepwatch's model. It can
   only use the reads Flukeline's bridge shares with `http://localhost:5520`
   (`bridge/bridge-actions.js`): `get_tours_state`, `find_departures`,
   `get_good_to_know`. They run in a hidden frame on Flukeline's own origin.
4. The Guide offers the gold-badge tours first.
5. When the visitor picks a tour and says to book, the Guide asks Flukeline again (a
   second consent card). Flukeline's `book_departure` asks to **open Flukeline's own
   window**. There the visitor sees the trip, the ethics badge, the price and "what
   localhost:5520 sent us" (tour, date, time, tickets), and types their name, email and
   phone. Deepwatch's chat gets back only the reservation code and the trip.

## Tests

```shell
node --test "tests/*.test.mjs"
.venv\Scripts\python -m pytest backend -q
```

36 site tests and 15 server tests (`backend/test_db.py` covers the database). Site tests: the network and its actions with the real runtime and a scripted model
(`agentified.test.mjs`), the shared reads and booking (`bridge_actions.test.mjs`), the
whale-tour rules: badges, seasons, spot filter, prices (`whale_tours.test.mjs`), and the
page's link to the database (`server_sync.test.mjs`).

`flukeline_tours.network.json` is built from `flukeline_tours.hocon`. Edit the `.hocon`,
then rebuild with the challenge's `build_network.mjs`, as for Deepwatch.

## Before hosting

Replace `http://127.0.0.1:5530` and `http://localhost:5520` with the real https
addresses here in `bridge/bridge-actions.js` and `bridge/booking-window.js` (`CALLERS`),
and on Deepwatch's side in `deepwatch.hocon` (`tools`, `link_labels`, the partner link in
`partner_rules`) and its `agent-manifest.json` (`allowed_peers`). Then rebuild both networks.
