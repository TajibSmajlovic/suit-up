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
| What an effect starts, it also ends: a listener, a timer, an observer, a loop. State and props are never changed in place.             | lint         |
| A repeated shape becomes shared on its third use. Two similar places are cheaper than a wrong abstraction.                             | review       |
| A new package needs a reason that the platform or a current package does not cover. Versions are exact.                                | review       |
| A comment says what the code cannot: a reason, a unit, a limit, a surprise of the browser. A better name replaces the others.          | review       |
| Generated files are regenerated, never edited: `src/routeTree.gen.ts`.                                                                 | routes check |

## Tests

A test calls the code as its user does and compares the result with a literal value.

| What                                                              | Where                                   | Runs in  |
| ----------------------------------------------------------------- | --------------------------------------- | -------- |
| Product rules, and other plain functions                          | beside the code, `*.test.ts`            | Node     |
| The database, and a part that needs a browser                     | beside the code, `*.browser.test.ts(x)` | Chromium |
| Whole screens with real data                                      | `tests/screens/`, `*.browser.test.tsx`  | Chromium |
| Theme contrast, lint rules and scripts                            | `tests/`                                | Node     |
| What only the whole app shows, such as offline use, Back and taps | `tests/e2e/`                            | Chromium |

A new end-to-end test needs a risk that the faster kinds cannot cover.

### Which tests to write

Each test guards one thing that the owner would notice, or one promise about stored data. Before adding one, name the mistake
that only this test would catch. When another test already fails for that mistake, extend that one.

- **Suggestion rules compare outfits.** "Brown shoes with black trousers cost points" stays true when the numbers are
  tuned. A test with the exact number of points fails after every tuning, and then nobody reads it.
  `src/domain/outfit-score.test.ts` has the helpers.
- **Switch the rule off once.** Set its number to 0 or return early, and see the new test fail.
- **Mock data and tools for development** get a test only for what could reach the real wardrobe.
- **Old formats keep their tests for as long as such data can exist.** A backup is kept for years, the plan of a day is
  gone the next morning.

### A failure always means a mistake

A test that fails now and then teaches everyone to ignore it, so there are no retries. Find out why it failed, and
change the test or the app until it cannot happen again.

- Every browser test starts on a new phone: `tests/screens/new-phone.ts` empties all storage first. Never count on
  what another test left behind.
- Wait for what the person sees, with `expect.element` or `expect.poll`. A value read once, right after a tap, is a
  race.
- Never wait for a number of seconds. To test what happens during a wait, hold the forecast or the animation, and let
  it go in the test.
- The time limits in `vite.config.ts` and `playwright.config.ts` stop a test that hangs. Raising one never fixes a
  test.
- Time and chance are fixed: the clock with fake timers, and the draw of Suit up in `tests/screens/open-app.tsx`.

Browser tests run as on a phone set to Bosnian. A date or number that follows the phone's language instead of
the app's then shows up in the test.
