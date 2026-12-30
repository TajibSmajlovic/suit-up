# The harness

Start with the [project guide](../../AGENTS.md) for a task or the [README](../../README.md#try-it-locally)
for a new checkout. This page explains how to maintain the checks, reproduce a screen and keep
the documentation in sync.

| Task                                       | Source                                                                                    | Check                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Update the guide, docs or project skills   | [Documentation checks](../../scripts/lib/docs.ts)                                         | `pnpm docs:check`                                 |
| Change import boundaries or file placement | [Architecture rules](../../tools/lint/architecture.ts)                                    | `tests/architecture/architecture.test.ts`         |
| Change design tokens                       | [Token rules](../../tools/lint/design-tokens.ts)                                          | `tests/theme/design-tokens.test.ts`               |
| Change a check                             | [Local runner](../../scripts/verify.ts) and [CI workflow](../../.github/workflows/ci.yml) | `pnpm check` and `pnpm verify`                    |
| Reproduce a screen with mock clothes       | [Agent server](../../scripts/agent.ts)                                                    | `pnpm agent:start` and `pnpm agent:logs`          |
| Look for stale plans or a running server   | [Cleanup report](../../scripts/agent-gc.ts)                                               | `pnpm agent:gc` reports without deleting anything |
| Check for unused code or private files     | [Project scripts](../../package.json)                                                     | `pnpm unused` and `pnpm private:check`            |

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

The [README](../../README.md) should let someone try the app without reading the code.
[AGENTS.md](../../AGENTS.md) maps engineering tasks to the relevant guide. Keep it within 120 lines.
Project skills live in `.agents/skills/`. The `.claude/skills` symlink points there.

`pnpm docs:check` checks root Markdown files, pages under `docs/` and project skills. It checks
relative links, heading targets, known commands, paths in backticks and reachability from
`AGENTS.md`. Review the rendered result and try the instructions too. The check cannot tell
whether the app still behaves as described.

- **Each fact has one place.** The others link to it. A number that the code has as a named value stays in the code, and the
  document names it.
- **Write what holds now.** How it came to be, what was tried and who has not seen it yet belong in the report to the owner. When a
  choice needs its reason, it is a [decision](../decisions.md).
- **Say what to do**, and then what to avoid when that is not clear from it. Each instruction has something to check it by.
- **Name the file that shows it.** An example in the code stays true, and `pnpm docs:check` finds one that has moved.
- **Remove a sentence that changes nothing** for the reader. A new one needs a mistake that it prevents.
- Private details, such as towns, brands and what somebody wears on a day, stay out: the repository is public.

## Pull requests

The [CI workflow](../../.github/workflows/ci.yml) runs on pull requests and pushes to `master`.
It splits `pnpm verify` across three jobs. Add new checks to the matching group in
[scripts/verify.ts](../../scripts/verify.ts) so local and CI runs agree. Each job checks the generated route tree first.

| Job          | Runs                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| `code`       | Formatting, lint, types, unused code, docs, private files and Node tests |
| `screens`    | Vitest browser tests in Chromium                                         |
| `production` | Production build followed by Playwright tests, including offline use     |

- The workflow reports `CI passed` when all three jobs pass. A failed screens or production job
  uploads available test artifacts for seven days.
- The intended ruleset for `master` requires an up-to-date pull request and `CI passed`, with no
  bypass. The owner merges. No separate approval is required because the author cannot approve their
  own pull request.
- Each pull request runs its own version of the checks. Explain any change to them in the
  [pull request template](../../.github/pull_request_template.md) so a reviewer can tell what passed.
- Keep private files out before a push. [The ignore list](../../.gitignore) names the permitted
  pictures and archives. [The private file check](../../scripts/check-private.ts) flags tracked
  files that match ignore rules.

## Real and mock data

Use `pnpm agent:start` for an isolated port per checkout, or [the README demo](../../README.md#try-it-locally)
for a fixed mock address. Both use `IS_MOCK` in [database.ts](../../src/data/database.ts).
Leave the [personal wardrobe](data-safety.md#where-the-real-clothes-are) to the owner.

Append a preset to the printed address. The first visit in a fresh tab starts with `full` and
`rain` unless you specify otherwise. Reloading the tab keeps edits. Changing the wardrobe preset
rebuilds the sample database at that origin. For independent sessions use separate browser contexts.

| Parameter   | Presets                                                                                                                     | Source                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `?mock=`    | `full` for sample clothes, `empty` for a new wardrobe, `many` for a long list, `photos` for pieces without figure placement | [Mock wardrobe](../../src/data/mock/mock-wardrobe.ts) |
| `?weather=` | `rain`, `snow`, `cold`, `mild`, `heat`, `failed` for no forecast, `outdated` for a stale forecast and a failed refresh      | [Mock weather](../../src/data/mock/mock-weather.ts)   |

For example, `/?mock=photos&weather=mild` shows the rails after **Suit up**. Nonempty presets
include [eight weeks of wear](../../src/data/mock/mock-history.ts). Tap **Mock data** to
[try an import](../product/import.md).

When a feature reads from outside, add its mock in `src/data/mock/` in the same change.
Mock weather answers in place of Open-Meteo so the real response parser still runs. Keep
mock-specific behavior out of features.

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
