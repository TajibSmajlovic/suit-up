# Decisions

Each one has its reason, so that it can be questioned when the reason no longer holds. Add a row when a
choice would surprise the next reader. Replace a row when the decision changes; git keeps the history.

## Agreed with the owner

| Decision                                                         | Reason                                                                                                        | Date       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------- |
| Installable web app, no server, no account, data in IndexedDB    | One person, works offline, nothing to run or pay for                                                          | 2026-12-27 |
| Everything official is in English, talk is in Bosnian            | One language in code, documents and interface                                                                 | 2026-12-27 |
| TanStack Router and Query instead of React Router                | Typed routes and search, one ecosystem for screens and data                                                   | 2026-12-27 |
| Three layers and automatic accessories in the first version      | The owner wears a shirt under a half-zip and wants accessories from the start                                 | 2026-12-27 |
| Separate commands for real and mock data in development          | The owner knows it from another project: it is always clear what is real                                      | 2026-12-27 |
| It moves as an Android app from the start                        | The owner wants a web app that looks and behaves as a native one                                              | 2026-12-27 |
| The whole harness from the start                                 | Later features should take only a few prompts                                                                 | 2026-12-27 |
| Clothes come in one file, prepared outside the app               | No AI inside the app, and no key to protect                                                                   | 2026-12-27 |
| Design G1, one light theme                                       | Chosen among drawn directions                                                                                 | 2026-12-27 |
| The name SuitUp, before that Klozet                              | It says better what the app does                                                                              | 2026-12-28 |
| Several wardrobes, one of them open                              | Clothes can be in more than one place, and only those at hand can be worn                                     | 2026-12-28 |
| The bow tie ties itself when the app opens                       | The owner asked for it. It takes under a second and nobody waits for it                                       | 2026-12-28 |
| An import never moves, removes or changes anything unasked       | The owner can correct an item, and the next package must not undo it                                          | 2026-12-28 |
| A turtleneck is a base, worn alone or under a blazer             | As a sweater it came over shirts, which the owner never wears                                                 | 2026-12-28 |
| A blazer goes under a jacket too, also over a t-shirt            | The owner wears it so. Only a vest over it still costs points                                                 | 2026-12-28 |
| Types and rules that fit the owner's real clothes                | The first rules gave sweaters in summer and never showed some scarves                                         | 2026-12-28 |
| Text or a picture on the front is a property of tops             | A printed t-shirt came to work under a blazer. Formality alone does not say it                                | 2026-12-28 |
| All changes of a package can be taken at once                    | Small updates and the drawings change many items                                                              | 2026-12-28 |
| Suit up is one motion, from the key to the dressed figure        | The owner saw separate steps that jumped. Now the same clothes go through all                                 | 2026-12-28 |
| The Suit up button looks like a real key                         | The owner asked for depth and an answer to the tap                                                            | 2026-12-28 |
| The photo of a piece is one tap away in its sheet                | The owner wants to see at once how it really looks                                                            | 2026-12-28 |
| Suit up spins the clothes like a slot machine                    | It was in design G1, and the owner asked where it went                                                        | 2026-12-28 |
| The figure wears the outfit, and we draw the clothes ourselves   | The owner asked for the figure, and does not want to make drawings with an AI                                 | 2026-12-28 |
| An outfit around one item, and a way back to the previous one    | The owner often knows one piece in the morning, and a quick Again lost good outfits                           | 2026-12-28 |
| The place and the source of the weather are one tap away         | The owner wants the room for the outfit, and the figure grows into it                                         | 2026-12-29 |
| Ten rules of React Doctor inside oxlint, not its own command     | Each catches a mistake that no other check saw. The whole tool mostly gave advice that was not worth a change | 2026-12-29 |
| pnpm, TypeScript 7 (the native compiler), newest stable versions | Speed. All chosen packages work with it                                                                       | 2026-12-27 |

## Technical choices

These are ours and can change without asking, as long as the product stays the same.

| Decision                                                                                     | Reason                                                                                                                                                     |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No server framework (TanStack Start)                                                         | Nothing to render or run on a server. The routes would move over if that changes                                                                           |
| Query over a hand-written store                                                              | It already does caching, loading and invalidation for IndexedDB reads                                                                                      |
| oxlint and oxfmt instead of ESLint and Prettier                                              | One fast tool that also runs type-aware rules, the TanStack rules and our own                                                                              |
| Our own lint rule for boundaries                                                             | Built-in rules cannot say "one feature must not import another" with a message that names the fix                                                          |
| shadcn components on Base UI, copied in when first used                                      | We own the code, and unused components do not pile up                                                                                                      |
| React Compiler                                                                               | Memoization by hand is not needed, so do not add `useMemo` or `useCallback` for speed. It silently skips a component it cannot read, so lint reports those |
| An app update waits until the app is closed                                                  | Code never changes under an open screen. The cost: an update arrives one start later                                                                       |
| Item types in one table, the schema built from it                                            | A new type is one row, and wrong combinations of properties cannot be stored                                                                               |
| Our own screen change instead of the router's                                                | The router turns both screens into pictures, which lose taps for as long as they move                                                                      |
| A drawing brings its own place on the figure                                                 | We draw it, so we know where it goes. Fitting it by type would be guesswork, with a table to keep                                                          |
| Pictures in their own store                                                                  | A list reads the items without loading every picture                                                                                                       |
| Mock clothes in a database of their own, on another port                                     | They can never mix with real ones, and both can run at once                                                                                                |
| fflate for the backup file                                                                   | A zip opens on any computer, and the import package will be one too                                                                                        |
| A backup is read back before it is handed over, with checksums of our own                    | The library for zips does not check the sums of a zip, and a broken backup is noticed too late                                                             |
| A restore replaces the wardrobe instead of merging                                           | The result is always exactly what is in the file. It asks first when there is something to lose                                                            |
| The last backup, the open wardrobe and the hours outside in `localStorage`                   | They describe this phone, not the clothes, so they must not travel with a backup                                                                           |
| Wardrobes are in version 1 of the database                                                   | The name of the database changed with the app, before there were real clothes to convert                                                                   |
| Deleting a wardrobe asks where its clothes go                                                | No item can be left without a place, and the last wardrobe can never be deleted                                                                            |
| The opening picture is written into `index.html`                                             | It has to show before the code of the app arrives                                                                                                          |
| The main button of the form is never disabled                                                | A gray button does not say what is missing. This one says it and opens it                                                                                  |
| Two picture inputs, camera and gallery                                                       | The picture picker of Android offers no camera                                                                                                             |
| The forecast in `localStorage`, not in the database                                          | It is there before the first screen shows, and a lost forecast is no loss                                                                                  |
| The plan of the day in `localStorage`                                                        | It is worth one day, so it needs no backup and no version of the database                                                                                  |
| Previous goes round instead of having a way forward                                          | One button is enough to reach every outfit shown, and none is lost                                                                                         |
| Accessories are worked out again, not stored                                                 | They follow the weather, the footwear and the choices, so a stored list would get old. Previous only prefers those it had                                  |
| Equally good accessories take turns by a hash of the clothes                                 | At random, the scarf would change at every look at the screen. Stored, it would get old                                                                    |
| Outfits with the same base share one chance                                                  | Otherwise a top that goes with many sweaters pushes out one that is worn alone                                                                             |
| A new type, color or optional property raises the version of the backup, not of the database | Stored records stay valid, but an older app must not take the file for one of its own                                                                      |
| Small copies of the pictures are made after each start, not stored                           | A new version of the database only for speed is not worth the risk to real clothes                                                                         |
| The history is stored by day and occasion, without an id                                     | A second tap can never save the same outfit twice                                                                                                          |
| The history holds the ids of items, not copies                                               | A new name or drawing shows there too. The cost: a deleted item is only a number                                                                           |
| Every combination of clothes is tried                                                        | 100 items take a fraction of a second, so nothing smarter is needed                                                                                        |
| Suit up is in the root route, not in a feature                                               | It needs the wardrobe, the forecast and the plan together                                                                                                  |
| Mock weather answers instead of the network                                                  | The reading of the answer, the errors and the offline case are the same code as for real                                                                   |
| A review of a package lives only in memory                                                   | The file is still on the phone. A stored review could get old and would need versions of its own                                                           |
| The policy of the page is a `<meta>` in the build                                            | It works at any address, also where the headers of the host cannot be set                                                                                  |
| The red key does not become "I wore this" after an outfit                                    | A quick second "Again" would write into the history, and tomorrow's outfit cannot be worn yet                                                              |
| The rails start from the clothes that pass behind the bare figure                            | They are one thing, faded and then awake. Measured on the screen at the tap, because an animation in CSS has no state                                      |
| No analytics or error reporting                                                              | One user, private data. Errors show on the screen and in `pnpm agent:logs`                                                                                 |
