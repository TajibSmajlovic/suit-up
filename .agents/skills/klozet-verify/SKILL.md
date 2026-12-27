---
name: klozet-verify
description: Run, inspect, screenshot, test or debug Klozet. Use to start or stop the app, read its errors, check a change before calling it finished, or find out why a check fails.
---

# Run and verify

## Run it

```bash
pnpm agent:start
```

It prints the address of this checkout's server and is safe to repeat. Each checkout has its own port, so
several can run at once. Tell the owner the exact address.

- `/wardrobe?sample` fills the wardrobe with 20 sample items, in development only.
- `pnpm agent:logs` shows the server and the browser's errors together.
- `pnpm agent:stop` stops only this checkout's server. Stop it when you finish.

The data belongs to one browser and one port. A new Playwright context starts empty.

## Look at it

Take screenshots with a Playwright script in your temporary folder, run from this checkout. Use a viewport
of 384 × 832 and scale 2, and wait for `networkidle`. Make the viewport taller to see a long page: a
full-page screenshot puts the bottom navigation in the middle.

For text at 130 %, set `font-size: 130%` on `html`.

## Check it

| When              | Run                                                                     |
| ----------------- | ----------------------------------------------------------------------- |
| While working     | `pnpm test:watch` or `pnpm exec vitest run <file>`                      |
| After each step   | `pnpm check`: all fast checks in parallel, all problems at once         |
| Before "finished" | `pnpm verify`: the same, then the production build and the offline test |

Offline use, installing and updates exist only in the production build: `pnpm build`, then `pnpm preview`.

## When something fails

Each check prints what is wrong and how to fix it. Read the first problem and fix the cause.

- A bug: reproduce it in the running app, write a test that fails for the same reason, then fix it.
- `pnpm routes:generate` fixes an outdated route tree.
- An empty screen with no error: read `pnpm agent:logs`, then the browser's IndexedDB.
- A check that is wrong for a real case: see [the harness](../../../docs/engineering/harness.md).

## Finished means

- [ ] `pnpm verify` passes, and you say so with its result
- [ ] You used the change in the running app, with sample data and with an empty wardrobe
- [ ] There are no errors in `pnpm agent:logs`
- [ ] The server is stopped, and `pnpm agent:gc` shows nothing you left behind
- [ ] The report names what you did not check
