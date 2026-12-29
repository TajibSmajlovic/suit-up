---
name: suitup-verify
description: Run, inspect, screenshot, test or debug SuitUp. Use to start or stop the app, read its errors, check a change before calling it finished, or find out why a check fails.
---

# Run and verify

## Run it

```bash
pnpm agent:start
```

It prints the address of this checkout's server and is safe to repeat. Each checkout has its own port, so
several can run at once. Tell the owner the exact address.

- It shows mock clothes, marked "Mock data".
- http://localhost:5180 (`pnpm dev`) holds the owner's real clothes, and no other copy exists except a backup. Leave that
  server and that address to the owner: open nothing there, and start nothing on that port.
- A new browser tab or Playwright context starts with all 30 mock items. A reload keeps what you changed.
- `/wardrobe?mock=empty` starts with an empty wardrobe, `?mock=many` with 120 items, and `?mock=photos` with
  pictures that the figure cannot wear. Add another start to `MOCK_STARTS` in
  `src/data/mock/mock-wardrobe.ts` when a state is hard to reach by hand.
- `/?weather=snow` changes the weather. [Real and mock data](../../../docs/engineering/harness.md#real-and-mock-data)
  has the other names.
- A tap on "Mock data" saves a package with every case of an import. Import it on Add.
- `pnpm agent:logs` shows the server and the browser's errors together.
- `pnpm agent:stop` stops only this checkout's server. Stop it when you finish.

## Look at it

Take screenshots with a Playwright script in your temporary folder, run from this checkout. Use a viewport
of 384 × 832 and scale 2, and wait for `networkidle`. Make the viewport taller to see a long page: a
full-page screenshot puts the bottom navigation in the middle.

For text at 130 %, set `font-size: 130%` on `html`.

## Check it

| When              | Run                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------- |
| While working     | `pnpm test:watch` or `pnpm exec vitest run <file>`                                     |
| After each step   | `pnpm check`: all fast checks in parallel, all problems at once                        |
| Before "finished" | `pnpm verify`: the same, then the production build and its tests, offline use included |

Offline use, installing and updates exist only in the production build: `pnpm build`, then `pnpm preview`.

## When something fails

Each check prints what is wrong and how to fix it. Read the first problem and fix the cause.

- A bug: reproduce it in the running app, write a test that fails for the same reason, then fix it.
- `pnpm routes:generate` fixes an outdated route tree.
- An empty screen with no error: read `pnpm agent:logs`, then the browser's IndexedDB.
- A check that is wrong for a real case: see [the harness](../../../docs/engineering/harness.md).

## Finished means

- [ ] `pnpm verify` passes, and you say so with its result
- [ ] You used the change in the running app, with mock clothes and with an empty wardrobe
- [ ] There are no errors in `pnpm agent:logs`
- [ ] The server is stopped, and `pnpm agent:gc` shows nothing you left behind
- [ ] The report names what you did not check
