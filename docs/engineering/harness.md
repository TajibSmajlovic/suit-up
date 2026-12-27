# The harness

The harness is everything that lets an agent build a feature from a short prompt and prove that it works:
the map, the checks, the running app and the plans. Read this when you change one of those parts.

| Part           | Where                                                                         | What proves it                                                                              |
| -------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Map            | `AGENTS.md`, at most 120 lines, with links to everything else                 | `pnpm docs:check`                                                                           |
| Knowledge      | `docs/`, each fact in one place                                               | `pnpm docs:check` finds dead links, dead paths, unknown commands and documents nobody links |
| Boundaries     | `tools/lint/architecture.ts`, `.oxlintrc.json`                                | `tests/architecture/architecture.test.ts`                                                   |
| Fast checks    | `scripts/verify.ts`, in parallel, every problem in one run                    | `pnpm check`                                                                                |
| Running app    | `scripts/agent.ts`: a port of its own per checkout, browser errors in the log | `pnpm agent:start`                                                                          |
| Test data      | `src/data/sample/`, loaded with `?sample`                                     | the wardrobe tests use it                                                                   |
| Procedures     | `.agents/skills/`, linked into `.claude/skills/`                              | `pnpm docs:check` reads them too                                                            |
| Plans and debt | `docs/plans/`                                                                 | `pnpm agent:gc` reports old plans and unused code, and changes nothing                      |

## When you change it

- An error message says what is wrong, how to fix it and where the rule is explained. The agent who reads it
  has no other context.
- When the same correction is needed twice, turn it into a type, a lint rule or a test. Text in a document is
  the last choice.
- Prove a new check by planting the mistake it is for, and watch it fail.
- The runner has no exceptions list. Fix the finding, or change the rule for everyone.
- Keep `pnpm check` under ten seconds. A slow check gets skipped.

## Left out on purpose

- **Continuous integration.** There is no remote repository. When there is one, it runs `pnpm verify`.
- **Logs, metrics and traces of a server.** There is no server. The browser log is in `pnpm agent:logs`.
- **Scheduled cleanup.** Run `pnpm agent:gc` when a piece of work ends.
- **Quality scores by area.** With one feature there is nothing to compare. Known gaps are in the
  [technical debt](../plans/tech-debt.md).
