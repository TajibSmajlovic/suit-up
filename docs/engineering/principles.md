# Principles

These hold for every change. The right column says what catches a violation; "review" means that nobody
else will, so check it yourself.

| Principle                                                                                                                              | Caught by    |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Data from outside, such as the database, a file or the network, is parsed with a zod schema in `src/data/`. Inside, types are trusted. | review       |
| A wrong state cannot be written down: use a union or a table instead of optional fields and flags.                                     | types        |
| Types are never forced. `any`, `!` and unsafe `as` are errors.                                                                         | lint         |
| Product rules are functions in `src/domain/`, and thresholds sit together as named values.                                             | lint, review |
| Every interface text is in `src/lib/copy.ts`.                                                                                          | lint         |
| Every color, text size and shadow is a token in `src/app.css`.                                                                         | lint, review |
| Code that nothing uses is deleted. Something is exported when a second file needs it.                                                  | knip         |
| A repeated shape becomes shared on its third use. Two similar places are cheaper than a wrong abstraction.                             | review       |
| A new package needs a reason that the platform or a current package does not cover. Versions are exact.                                | review       |
| Generated files are regenerated, never edited: `src/routeTree.gen.ts`.                                                                 | routes check |

## Tests

A test calls the code as its user does and compares the result with a literal value.

| What                                                              | Where                                   | Runs in  |
| ----------------------------------------------------------------- | --------------------------------------- | -------- |
| Product rules                                                     | beside the rule, `*.test.ts`            | Node     |
| Database, and screens with real data                              | beside the code, `*.browser.test.ts(x)` | Chromium |
| Theme contrast, lint rules and scripts                            | `tests/`                                | Node     |
| What only the whole app shows, such as offline use, Back and taps | `tests/e2e/`                            | Chromium |

A new end-to-end test needs a risk that the faster kinds cannot cover.

Browser tests run as on a phone set to Bosnian. A date or number that follows the phone's language instead of
the app's then shows up in the test.
