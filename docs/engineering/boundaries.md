# Boundaries

`tools/lint/architecture.ts` and `.oxlintrc.json` enforce these rules on every import. Each message has
the rule's name, what is wrong, how to fix it and a link to the section here.

| Folder            | May import from                                        |
| ----------------- | ------------------------------------------------------ |
| `src/routes/`     | everything below                                       |
| `src/features/`   | its own feature, components, data, domain, lib, assets |
| `src/components/` | components, lib, assets                                |
| `src/data/`       | data, domain, lib, assets                              |
| `src/domain/`     | domain                                                 |
| `src/lib/`        | lib                                                    |
| `src/assets/`     | nothing                                                |

## module-placement

Code lives in one of the seven folders, or directly in `src/` when it starts the app. A new folder would
be outside every other rule, so adding one means adding its row to the table, here and in the lint rule.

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
`globalThis` and `self`. Offline behavior,
parsing and versions are then solved once. A feature calls a query or a write function.

## pure-domain

`src/domain/` gives the same result for the same input. The time, the forecast and random numbers come
in as arguments, and `window`, `globalThis` and `self` are off limits, so every rule can be tested with one plain call and a surprising outfit can be repeated.
It uses no package except zod.
