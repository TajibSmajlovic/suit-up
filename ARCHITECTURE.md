# Architecture

SuitUp is a static React app. TanStack Router loads screens, TanStack Query shares data between
them, and the browser runs the [outfit rules](docs/product/suggestions.md). The production build
uses a service worker to cache the app for offline use. The only external services the app calls
are Open-Meteo's town search and forecast.

## From Suit up to History

```mermaid
flowchart TD
  wardrobe["Open wardrobe and wear history"] --> day["Plan for each day and night"]
  weather["Forecast or dry-day estimate"] --> day
  day --> choose["Choose an outfit for the occasion"]
  choose --> today["Show it on Today"]
  today -->|Again| choose
  today -->|Wore it| worn[("History by day, part of the day and occasion")]
```

1. [The root route](src/routes/__root.tsx) calls `loadDay` before the first screen opens. It loads
   wardrobes, items, wear history, hours outside and the saved plans. The forecast can arrive later.
2. The app shell combines those queries once. [useDay](src/routes/-hooks/use-day.ts) shares the
   clock, plans and history between Today, the item page and the navigation. If the first forecast is still
   pending when you tap **Suit up**, [useMakeOutfit](src/routes/-hooks/use-make-outfit.ts) waits for
   it to succeed or fail. [dayFor](src/domain/day.ts) makes a plan with its weather for each
   [day and night](docs/product/suggestions.md#day-and-night) ahead, and says which one Today shows.
3. [Suit up](src/routes/-components/suit-up.tsx) passes a random number into the
   [plan](src/domain/plan.ts). [The suggestion code](src/domain/suggest.ts) scores combinations and
   draws from the best candidates. The same inputs reproduce a choice in a test.
4. [Today](src/routes/index.tsx) shows the result on the [figure](docs/product/avatar.md) or on
   rails. **Again** updates the plan. [Wore it](src/features/outfit/wear-button.tsx) writes the
   outfit to [History](src/data/worn.ts).

## Where state lives

| Where                             | What it remembers                                                                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| React and TanStack Query          | Open sheets, the [package review](src/data/package.ts) and the [spin](src/data/plan.ts). Reloading clears them.                          |
| URL                               | [Filters](src/routes/wardrobe/filters.tsx) and the [screen that opened an item](src/routes/wardrobe/$itemId/route.tsx) survive a reload. |
| `localStorage`                    | Open wardrobe ID, hours outside, forecasts, plans and last backup date. These stay in this browser.                                      |
| [IndexedDB](src/data/database.ts) | Wardrobes, places, items, pictures and wear history. A backup includes all four stores.                                                  |

The `items` and `wardrobes` stores use IDs. The `images` store keeps blobs separate so a list can
open before every picture loads. The `worn` store uses the day, its part and the occasion as a compound key.
[Data safety](docs/engineering/data-safety.md) covers upgrades, backups and moving to a new address.

## Where to make a change

- **Startup.** [main.tsx](src/main.tsx) loads sample data in mock mode.
  [router.tsx](src/router.tsx) creates the router and query client for both the app and screen tests.
- **A screen.** [Add](src/routes/add/index.tsx) loads the review in its route loader and reads it
  through a hook. [Move clothes](src/routes/wardrobe/move.tsx) calls a mutation that refreshes
  the affected queries. Keep storage and network calls in `src/data/`.
- **A clothing type.** Start with its slot, section and weather properties in
  [item-types.ts](src/domain/item-types.ts). Check the [item schema](src/domain/item.ts) for
  properties specific to the type and the [backup rules](docs/engineering/data-safety.md#backup)
  before changing what the app accepts.
- **A route.** Add it in `src/routes/`. Run `pnpm routes:generate` to rebuild `src/routeTree.gen.ts`.

[Boundaries](docs/engineering/boundaries.md) lists the allowed imports.
[The project guide](AGENTS.md) maps the rest of the repository.
