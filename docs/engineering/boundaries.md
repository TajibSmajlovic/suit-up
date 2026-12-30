# Boundaries

[The architecture rule](../../tools/lint/architecture.ts) and [lint configuration](../../.oxlintrc.json)
check file placement and imports in `src/`. Each diagnostic links to the matching rule below.
For a worked example, follow [an outfit from Suit up to History](../../ARCHITECTURE.md#from-suit-up-to-history).

| Folder            | May import from                                        |
| ----------------- | ------------------------------------------------------ |
| `src/routes/`     | routes and all folders below                           |
| `src/features/`   | its own feature, components, data, domain, lib, assets |
| `src/components/` | components, lib, assets                                |
| `src/data/`       | data, domain, lib, assets                              |
| `src/domain/`     | domain                                                 |
| `src/lib/`        | lib                                                    |
| `src/assets/`     | nothing                                                |

## module-placement

Code lives in one of the seven folders, or directly in `src/` when it starts the app. A new folder would
be outside every other rule, so adding one means adding its row to the table, here and in the lint rule.

## route-parts

The router makes a screen of every file in `src/routes/`, unless a name on its path starts with a dash. Two folders with
a dash hold what screens share, at the level of the screens that share it:

| Folder         | Holds                                               | Example                               |
| -------------- | --------------------------------------------------- | ------------------------------------- |
| `-hooks/`      | Hooks and loaders that put data together            | `src/routes/-hooks/use-day.ts`        |
| `-components/` | Components that need more than one feature or query | `src/routes/-components/suit-up.tsx`  |
| both, deeper   | What only the screens of that folder share          | `src/routes/add/-hooks/use-review.ts` |

A new part of a screen goes to the first place that fits:

1. It shows one capability, such as a button that saves a worn outfit: `src/features/<name>/`, with plain values and
   callbacks.
2. Only this screen needs it: the file of the screen, below the screen itself.
3. Several screens need it: `-components/` or `-hooks/` of the folder that holds them all.

## test-placement

A test of one file sits beside it, as `stage.test.ts` beside `stage.ts`. A test that opens a whole screen belongs to no
file, so it is in `tests/screens/`, one file for each screen or flow. `src/` itself holds only what starts the app.

## layer-direction

Imports point down the table. Lower layers then stay usable and testable without the ones above. When a
lower layer needs something from above, pass it in as a value or a function.

## feature-isolation

One feature never imports another, so a feature can change or disappear on its own. Three ways to
combine them:

- Put both on the same route.
- Move a shared rule to `src/domain/`.
- Move shared interface to `src/components/`.

## data-access

Only `src/data/` opens IndexedDB, calls `fetch` or touches other browser storage, by name or through `window`,
`globalThis` and `self`. Offline behavior, parsing and versions are then solved once. A feature calls a query or a write function.

## pure-domain

`src/domain/` gives the same result for the same input. The time, the forecast and random numbers come
in as arguments, and `window`, `globalThis` and `self` are off limits, so every rule can be tested with one plain call and a surprising outfit can be repeated.
Production domain code can import Zod. Tests beside it can also import Vitest.
