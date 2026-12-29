# The harness

The harness is everything that lets an agent build a feature from a short prompt and prove that it works:
the map, the checks, the running app and the plans. Read this when you change one of those parts.

| Part           | Where                                                                                       | What proves it                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Map            | `AGENTS.md`, at most 120 lines, with links to everything else                               | `pnpm docs:check`                                                                                                 |
| Knowledge      | `docs/`, each fact in one place                                                             | `pnpm docs:check` finds dead links, dead paths, unknown commands and documents nobody links                       |
| Boundaries     | `tools/lint/architecture.ts`, `.oxlintrc.json`                                              | `tests/architecture/architecture.test.ts`                                                                         |
| Design tokens  | `tools/lint/design-tokens.ts`                                                               | `tests/theme/design-tokens.test.ts`                                                                               |
| Fast checks    | `scripts/verify.ts`, in parallel, every problem in one run                                  | `pnpm check`                                                                                                      |
| Pull requests  | `.github/workflows/ci.yml`, the same checks in three parts at once                          | `CI passed` on the pull request                                                                                   |
| Running app    | `scripts/agent.ts`: a port of its own per checkout, mock clothes, browser errors in the log | `pnpm agent:start`                                                                                                |
| Mock data      | `src/data/mock/`, shown by `pnpm dev:mock`                                                  | its tests: every item type, never in the real wardrobe, never in a production build                               |
| Procedures     | `.agents/skills/`. `.claude/skills` is one link to that folder, so nothing is written twice | `pnpm docs:check` reads them too                                                                                  |
| Plans and debt | `docs/plans/`                                                                               | `pnpm agent:gc` reports old plans and a server left running, and changes nothing. `pnpm unused` finds unused code |

## When you change it

- An error message says what is wrong, how to fix it and where the rule is explained. The agent who reads it
  has no other context.
- When the same correction is needed twice, turn it into a type, a lint rule or a test. Text in a document is
  the last choice.
- Prove a new check by planting the mistake it is for, and watch it fail.
- The runner has no exceptions list. Fix the finding, or change the rule for everyone.
- Keep `pnpm check` under 15 seconds. A slow check gets skipped.
- A check that is turned off for one line has its reason after `--` on that line.

## How to write the documents

The reader is an agent who has never seen the project and has one task.

- **Each fact has one place.** The others link to it. A number that the code has as a named value stays in the code, and the
  document names it.
- **Write what holds now.** How it came to be, what was tried and who has not seen it yet belong in the report to the owner. When a
  choice needs its reason, it is a [decision](../decisions.md).
- **Say what to do**, and then what to avoid when that is not clear from it. Each instruction has something to check it by.
- **Name the file that shows it.** An example in the code stays true, and `pnpm docs:check` finds one that has moved.
- **Remove a sentence that changes nothing** for the reader. A new one needs a mistake that it prevents.
- Private details, such as towns, brands and what somebody wears on a day, stay out: the repository is public.

## Pull requests

CI runs `pnpm verify` in three parts, on a machine each: `code`, `screens` and `production`. A new step goes into one of
them in `scripts/verify.ts`, so it runs here and there. More parts would not be faster: each one installs everything first.

- `CI passed` is the only check that GitHub requires. It passes when every part does.
- The repository needs a ruleset for `master`: changes come in only through a pull request that is up to date with `master`
  and has `CI passed`, and nobody can bypass it. It asks for no approval, because an agent works with the owner's account and GitHub lets nobody
  approve their own pull request. The owner merges.
- A failed part keeps its screenshots and traces for 7 days, at the bottom of the run's page.
- CI runs the checks as the pull request leaves them, so a weakened check passes too. That is why the template asks for
  changes to the checks.
- The repository is public, and CI looks only after a push. `.gitignore` therefore keeps out every picture and zip that it
  does not name, and `scripts/check-private.ts` finds one that was added by force.

## Real and mock data

`pnpm dev` shows real data and `pnpm dev:mock` shows made-up data. `IS_MOCK` in `src/data/database.ts` is the
only switch, and only `src/data/`, `src/main.tsx` and the "Mock data" label read it. Screens and features never
know which one they show.

When a feature reads something from outside, give it a mock in `src/data/mock/` in the
same change. Mock mode then works without a network and reaches the states that are rare for real.

The forecast is the example: `src/data/mock/mock-weather.ts` answers in place of Open-Meteo, so the code that reads the
answer runs in mock mode and in the tests too. `?weather=` takes `rain`, `snow`, `cold`, `mild`, `heat`, `failed`
(there was never a forecast) and `outdated` (only yesterday's).

The mock clothes come with eight weeks of history, up to yesterday: `src/data/mock/mock-history.ts`.

A tap on the "Mock data" label saves a package with every case that an import can meet. Import it on Add as a real
one: with `?mock=full` most of it is already there, and with `?mock=empty` all of it is new.

## Reviewing outfits

The rotation test in `src/domain/suggest.test.ts` simulates 30 mornings. The separate visual review
uses `pnpm review:outfits /path/to/backup.zip`. It builds the app, restores that file into a fresh
browser on a temporary local port and fixes the forecast for Work, 20:00 to 24:00, cloudy, −2 to −1 °C.
Use a backup with a place, drawings on the figure and enough winter outfits. For direct comparisons
use the same backup, including its history. The command saves 50 consecutive Again screenshots and
`outfits.json` in a new private temporary folder. It prints that path and leaves the backup untouched.
Append `--all` to review Work, Going out and Casual with the same wardrobe and weather. Each has its
own 50 screenshots and list of items in a separate folder.

## Left out on purpose

- **`CLAUDE.md`.** Claude Code reads `AGENTS.md` by itself, from version 2.1.277. A `CLAUDE.md` or
  `CLAUDE.local.md` here or in a folder above turns that off, so add neither. A start with `--debug-file` logs
  which file it loaded.
- **Storybook.** With a handful of components, mock mode and the browser tests show every state. It pays off
  when one component has many states of its own.
- **Fallow.** It also finds repeated and complex code, but the rest repeats knip and our own boundaries.
- **Logs, metrics and traces of a server.** There is no server. The browser log is in `pnpm agent:logs`.
- **Scheduled cleanup.** Run `pnpm agent:gc` when a piece of work ends.
- **Quality scores by area.** The app is small enough to review as a whole. Known gaps are in the
  [technical debt](../plans/tech-debt.md).
