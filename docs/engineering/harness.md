# The harness

Start with the [project guide](../../AGENTS.md) for a task or the [README](../../README.md#try-it-locally)
for a new checkout. This page explains how to maintain the checks, reproduce a screen and keep
the documentation in sync.

| Task                                       | Source                                                                                     | Check                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Update the guide, docs or project skills   | [Documentation checks](../../scripts/lib/docs.ts)                                          | `pnpm docs:check`                         |
| Change import boundaries or file placement | [Architecture rules](../../tools/lint/architecture.ts)                                     | `tests/architecture/architecture.test.ts` |
| Change design tokens                       | [Token rules](../../tools/lint/design-tokens.ts)                                           | `tests/theme/design-tokens.test.ts`       |
| Change a check                             | [Local runner](../../scripts/verify.ts) and [CI workflow](../../.github/workflows/ci.yml)  | `pnpm check` and `pnpm verify`            |
| Change where or how the app is deployed    | [Cloudflare setup](../../wrangler.jsonc) and [CI workflow](../../.github/workflows/ci.yml) | [Deployment](#deployment)                 |
| Reproduce a screen with mock clothes       | [Agent server](../../scripts/agent.ts)                                                     | `pnpm agent:start` and `pnpm agent:logs`  |
| Check for unused code or private files     | [Project scripts](../../package.json)                                                      | `pnpm unused` and `pnpm private:check`    |

## When you change it

- An error message says what is wrong, how to fix it and where the rule is explained. Whoever reads it, a person or an
  agent, has no other context.
- When the same correction is needed twice, turn it into a type, a lint rule or a test. Text in a document is
  the last choice.
- Prove a new check by planting the mistake it is for, and watch it fail.
- The runner has no exceptions list. Fix the finding, or change the rule for everyone.
- Keep `pnpm check` under half a minute. A slow check gets skipped.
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
- **Write what holds now.** How it came to be and what was tried belong in the pull request. When a
  choice needs its reason, it is a [decision](../decisions.md).
- **Say what to do**, and then what to avoid when that is not clear from it. Each instruction has something to check it by.
- **Name the file that shows it.** An example in the code stays true, and `pnpm docs:check` finds one that has moved.
- **Remove a sentence that changes nothing** for the reader. A new one needs a mistake that it prevents.
- Private details, such as towns, brands and what somebody wears on a day, stay out. Git keeps them after they are deleted.

## Pull requests

Every change reaches `master` through a pull request, and every merge there [goes live](#deployment).

1. Work on a branch from the latest `master`, named after the change.
2. Push the branch and open a pull request.
3. Merge when `CI passed` is green and the branch has the latest `master`.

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
- `CI passed` is the one check for a ruleset on `master` to require, together with an up-to-date pull request.
  GitHub's free plan offers rulesets only for public repositories. Leave a required approval out while there is one
  maintainer: nobody can approve their own pull request.
- Each pull request runs its own version of the checks. Explain any change to them in the
  [pull request template](../../.github/pull_request_template.md) so a reviewer can tell what passed.
- Keep private files out before a push. [The ignore list](../../.gitignore) names the permitted
  pictures and archives. [The private file check](../../scripts/check-private.ts) flags tracked
  files that match ignore rules.

## Deployment

After a merge, the `Deploy` job of the [CI workflow](../../.github/workflows/ci.yml) waits for `CI passed`. Then it sends
the build that the `production` job tested to Cloudflare Workers. When a check fails, the version before stays live.

- [wrangler.jsonc](../../wrangler.jsonc) holds the name of the app, which is part of its address. Changing it
  [leaves the clothes behind](data-safety.md#moving-to-another-address).
- Only static files are deployed. Requests for them are free without a limit, while code on the server has a daily one.
- The repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` give access. The token needs the
  template **Edit Cloudflare Workers**.
- Leave Cloudflare's own connection to the repository off. It publishes a push without waiting for the checks.
- To undo a deploy, revert its pull request and merge that.

## Real and mock data

Use `pnpm agent:start` for an isolated port per checkout, or [the README demo](../../README.md#try-it-locally)
for a fixed mock address. Both use `IS_MOCK` in [database.ts](../../src/data/database.ts).
Neither touches the [real clothes](data-safety.md#where-the-real-clothes-are).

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

## Left out on purpose

- **`CLAUDE.md`.** Claude Code reads `AGENTS.md` by itself, from version 2.1.277. A `CLAUDE.md` or
  `CLAUDE.local.md` here or in a folder above turns that off, so add neither. A start with `--debug-file` logs
  which file it loaded.
- **Storybook.** With a handful of components, mock mode and the browser tests show every state. It pays off
  when one component has many states of its own.
- **Fallow.** It also finds repeated and complex code, but the rest repeats knip and our own boundaries.
- **Logs, metrics and traces of a server.** There is no server. The browser log is in `pnpm agent:logs`.
- **Quality scores by area.** The app is small enough to review as a whole. Known gaps are in the
  [technical debt](../plans/tech-debt.md).
