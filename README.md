# Klozet

A wardrobe on your phone that suggests what to wear today. It is an installable web app for one
person: no account, no server and no AI inside. Clothes, pictures and history stay in the browser's
database on the phone.

## Run it

You need [pnpm](https://pnpm.io) 12. It downloads the right Node version by itself.

```bash
pnpm install
pnpm dev
```

Open `/wardrobe?sample` to fill the wardrobe with sample clothes.

Before you call a change finished, run every check:

```bash
pnpm verify
```

The browser tests need Chromium once: `pnpm exec playwright install chromium`.

[AGENTS.md](AGENTS.md) is the map of the code and the documents.
