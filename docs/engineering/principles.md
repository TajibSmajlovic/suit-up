# Principles

Use these principles for every change. The right column shows which checks enforce each rule.
“Review” marks what you need to check yourself.

| Principle                                                                                                                   | Caught by    |
| --------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Parse records, files and network responses with Zod in `src/data/` and URL parameters in the route. Trust the parsed types. | review       |
| Use unions or tables to rule out invalid combinations of optional fields and flags.                                         | types        |
| Types are never forced. `any`, `!` and unsafe `as` are errors.                                                              | lint         |
| Product rules are functions in `src/domain/`, and thresholds sit together as named values.                                  | lint, review |
| Every interface text is in `src/lib/copy.ts`.                                                                               | lint         |
| Every color, text size and shadow is a token in `src/app.css`.                                                              | lint, review |
| Code that nothing uses is deleted. Something is exported when a second file needs it.                                       | knip         |
| Clean up listeners, timers, observers and loops when an effect ends. Treat state and props as immutable.                    | lint         |
| A repeated shape becomes shared on its third use. Two similar places are cheaper than a wrong abstraction.                  | review       |
| A new package needs a reason that the platform or a current package does not cover. Versions are exact.                     | review       |
| Use comments for reasons, units, limits and browser quirks. Prefer a clearer name where possible.                           | review       |
| Regenerate `src/routeTree.gen.ts` with `pnpm routes:generate`.                                                              | routes check |

## Tests

Test the result a user can observe or a guarantee the data layer makes. Write the expected
result independently of the code under test.

| What                                                              | Where                                   | Runs in  |
| ----------------------------------------------------------------- | --------------------------------------- | -------- |
| Product rules, and other plain functions                          | beside the code, `*.test.ts`            | Node     |
| The database, and a part that needs a browser                     | beside the code, `*.browser.test.ts(x)` | Chromium |
| Whole screens with sample data and real browser storage           | `tests/screens/`, `*.browser.test.tsx`  | Chromium |
| Theme contrast, lint rules and scripts                            | `tests/`                                | Node     |
| What only the whole app shows, such as offline use, Back and taps | `tests/e2e/`                            | Chromium |

A new end-to-end test needs a risk that the faster kinds cannot cover.

### Which tests to write

Each test guards one thing that the wearer would notice, or one promise about stored data. Before adding one, name the mistake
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

- [Vitest browser tests](../../tests/screens/new-phone.ts) clear local storage, session storage
  and IndexedDB before each test. Playwright gives each end-to-end test its own browser context.
  Use sample clothes in both.
- Wait for what the person sees, with `expect.element` or `expect.poll`. A value read once, right after a tap, is a
  race.
- Never wait for a number of seconds. To test what happens during a wait, hold the forecast or the animation, and let
  it go in the test.
- The time limits in `vite.config.ts` and `playwright.config.ts` stop a test that hangs. Raising one never fixes a
  test.
- Time and chance are fixed: the clock with fake timers, and the draw of Suit up in `tests/screens/open-app.tsx`.

Both browser suites use Chromium at 384 × 832 with the Bosnian locale. This makes accidental use
of the phone's language visible in dates and numbers. [Vitest](../../vite.config.ts) reduces motion.
Check transitions against the production build in [Playwright](../../playwright.config.ts).
