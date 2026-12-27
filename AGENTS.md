# Klozet agent guide

Klozet is an installable web app for one phone. It stores one person's clothes and suggests an outfit
for the weather and the occasion. Everything runs in the browser: React, TanStack Router and Query,
and IndexedDB. There is no server.

This file is a map. Open the document for the part you are changing.

## Language

Code, file names, documents, tests, logs and the app's own texts are in English. The owner writes in
Bosnian, so answer in Bosnian and use the [glossary](docs/product/glossary.md) for the same word
everywhere. Item names are the owner's own content and stay as written.

## Where code goes

| Folder               | Owns                                                            |
| -------------------- | --------------------------------------------------------------- |
| `src/routes/`        | One file per screen: loads data and puts features together      |
| `src/features/`      | One folder per capability. Features do not know each other      |
| `src/components/`    | Shared interface without product rules. `ui/` comes from shadcn |
| `src/data/`          | IndexedDB, the network and every query                          |
| `src/domain/`        | Product rules as pure functions, types and schemas              |
| `src/lib/`           | Small helpers, and every interface text in `copy.ts`            |
| `src/assets/`        | Drawings                                                        |
| `scripts/`, `tools/` | Checks and tools for working on the app                         |

Lint enforces the direction of imports and names the fix.
[Boundaries](docs/engineering/boundaries.md) explains each rule.

## What to read

| When you                                                | Read                                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Need the whole picture                                  | [ARCHITECTURE.md](ARCHITECTURE.md)                                                      |
| Decide what the app should do                           | [Product overview](docs/product/overview.md), which links every product rule            |
| Build or change a feature                               | Skill `klozet-feature` in [.agents/skills](.agents/skills/klozet-feature/SKILL.md)      |
| Touch anything visible                                  | Skill `klozet-design` in [.agents/skills](.agents/skills/klozet-design/SKILL.md)        |
| Run, inspect or verify the app                          | Skill `klozet-verify` in [.agents/skills](.agents/skills/klozet-verify/SKILL.md)        |
| Change stored data, import, backup, location or updates | [Data safety](docs/engineering/data-safety.md)                                          |
| Wonder why something is the way it is                   | [Decisions](docs/decisions.md)                                                          |
| Look for the next piece of work                         | [Version 1 plan](docs/plans/active/v1.md) and [technical debt](docs/plans/tech-debt.md) |
| Change the checks, tools or these documents             | [The harness](docs/engineering/harness.md)                                              |

## Commands

[README.md](README.md) has the first setup on a new machine.

```bash
pnpm install       # once per checkout
pnpm agent:start   # one server with mock clothes for this checkout, prints its address
pnpm agent:logs    # server and browser errors together
pnpm agent:stop
pnpm check         # every fast check at once, a few seconds
pnpm verify        # check, production build and its tests
```

Share the exact address after each start, so the owner can follow along.

## Rules

- [Principles](docs/engineering/principles.md) hold for every change.
- Finish with `pnpm verify`, and look at the changed screen at 384 × 832.
- A product rule that is marked as a proposal is not decided. Build it so that it is one value to
  change, and say in your report that it is still a proposal.
- When a check is wrong for a real case, change the rule and its document together. A disabled rule
  needs its reason on the same line.
- Update the document in the same change as the behavior it describes.
- Staging, commits, pushes and publishing wait for the owner's explicit word each time.
