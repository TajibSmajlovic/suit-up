# SuitUp

A wardrobe on your phone that suggests what to wear today. It is an installable web app for one
person: no account, no server and no AI inside. Clothes, pictures and history stay in the browser's
database on the phone.

## Run it

You need [pnpm](https://pnpm.io) 12. It downloads the right Node version by itself.

```bash
pnpm install
pnpm dev
```

| To see                              | Use                                              |
| ----------------------------------- | ------------------------------------------------ |
| Your own clothes, empty at first    | `pnpm dev`, http://localhost:5180                |
| Made-up clothes, marked "Mock data" | `pnpm dev:mock`, http://localhost:5181           |
| A wardrobe with nothing in it       | http://localhost:5181/wardrobe?mock=empty        |
| A wardrobe with 120 items           | http://localhost:5181/wardrobe?mock=many         |
| Snow, or no forecast at all         | http://localhost:5181/?weather=snow, or `failed` |

Both can run at once. Each has its own database, so mock clothes never mix with yours. The addresses are
fixed because the browser keeps a wardrobe per address: on another port yours would look empty.

Before you call a change finished, run every check:

```bash
pnpm verify
```

The browser tests need Chromium once: `pnpm exec playwright install chromium`.

[AGENTS.md](AGENTS.md) is the map of the code and the documents.
