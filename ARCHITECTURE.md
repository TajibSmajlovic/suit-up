# Architecture

SuitUp is a static web app. The browser downloads it once, a service worker keeps it for offline use,
and all data stays in IndexedDB on the phone.

```mermaid
flowchart TD
  routes["routes: screens"] --> features
  routes --> data
  features["features: capabilities"] --> components
  features --> data["data: queries and writes"]
  data --> domain["domain: pure rules and schemas"]
  features --> domain
  data --> idb[("IndexedDB")]
  data --> weather["Open-Meteo"]
```

Dependencies point down only. [Boundaries](docs/engineering/boundaries.md) has the exact rules.

## How a screen gets its data

1. A `loader` asks TanStack Query for the data, so the screen opens complete. Suit up is on every screen, so the loader
   of `src/routes/__root.tsx` gets the wardrobes, the items, the hours outside and the plan of the day. A screen that needs more has its own.
2. The query in `src/data/` reads IndexedDB and parses the records with the schema from `src/domain/`.
3. The screen reads the same query with `useSuspenseQuery` and gives plain values to a feature. A picture is
   the exception: `ItemDrawing` loads its own, so a list never waits for all of them.
4. A write goes through a function in `src/data/`, and the mutation then invalidates the query.

`src/routes/add/index.tsx` is the example for steps 1 to 3. `src/routes/wardrobe/move.tsx` writes.

Query holds what comes from the database, and two things in memory that
several parts of the app share: the open review of a package, and the spin of the rails. The
address holds what the back button should undo, such as filters. React state holds the rest. There is no other store.

## Entry points

- `src/main.tsx` starts the app. Under `pnpm dev:mock` it first fills the mock wardrobe.
- `src/router.tsx` creates the router and the query client. Tests use the same function.
- `src/routes/__root.tsx` holds the frame: the page column and the bottom navigation.
- `src/routes/-components/suit-up.tsx` is the middle button, and `src/routes/-hooks/use-day.ts` puts together what it and Today need.
- `src/routeTree.gen.ts` is generated from `src/routes/`. `pnpm routes:generate` rebuilds it.

## The model

`src/domain/item-types.ts` has one row per clothing type: its slot in an outfit, its section in the
wardrobe and the weather properties it must have. The schema in `src/domain/item.ts` is built from that
table, so a belt with warmth or a coat without waterproofing cannot exist. A new type is one new row.

## The suggestion

`dayFor` in `src/domain/day.ts` turns the clothes, the forecast, the time and the saved plan into one `Day`. Everything
that Today can do is a function in `src/domain/plan.ts` from one plan to the next, and `src/data/plan.ts` saves it. The
time and the random number come from outside, so every rule is tested without a browser. What was worn comes in as
a number of days ago, so the domain needs no calendar. The rules are in
[Suggestions](docs/product/suggestions.md).

`OutfitList` in `src/features/outfit/` shows the outfit on rails, and `reel.ts` beside it
puts the clothes on each of them. When `dress` in `src/domain/figure.ts` can dress the whole outfit, `OutfitFigure` takes
the middle of the rails once they have stopped.
`src/routes/-hooks/use-spin.ts` connects the button with the rails.

## Stored data

The database has four stores: `items` and `wardrobes`, by id, `images`, which holds the picture files by their own id,
and `worn`, the history, by day and occasion. Pictures are apart so that a list never loads them all. [Data safety](docs/engineering/data-safety.md)
covers versions, updates and backup.
