# SuitUp

SuitUp suggests what to wear from the clothes you own. Pick **Work**, **Going out** or **Casual**.
It checks the weather for the hours you'll be outside and puts together one outfit, down to the
shoes and accessories.

[Try it locally](#try-it-locally) · [Your wardrobe](#your-own-wardrobe) · [Project guides](#project-guides)

![Five SuitUp screens. A wardrobe with photos of real clothes, a burgundy blazer as a photo, the outfit for a 2° workday with that blazer under a camel coat, the same blazer as a drawing, and Adjust, which explains each choice.](docs/design/screens/suitup.png)

**Suit up** spins the rails, and the outfit they stop on dresses the figure. **Again** finds another one.

<p align="center">
  <img src="docs/design/screens/suit-up.webp" width="300" alt="A recording with sample clothes. A tap on Suit up spins five rows of clothes. They stop one after another, and the figure puts on a coat, a blazer, a shirt, chinos and shoes, then a hat, gloves and an umbrella. A tap on Again brings another outfit.">
</p>

To keep the shirt, tap it and choose **Lock**. Close the sheet and tap **Again** to find
another outfit around the same shirt. Only **Wore it** adds an outfit to History.

## Try it locally

Install [pnpm](https://pnpm.io/installation) 12 and run these commands from the repository root.
The install step downloads the Node version specified in [package.json](package.json).

```sh
pnpm install
pnpm dev:mock
```

Open [localhost:5181](http://localhost:5181/) and tap **Suit up**. The **Mock data** label means
you're using sample clothes, wear history and weather.

Open each link in a new tab. It starts with fresh sample clothes, and reloading it keeps your edits.

| Try this                                                              | What to look for                                                           |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Snow in the forecast](http://localhost:5181/?mock=full&weather=snow) | Tap **Suit up**, then **Adjust** to see why each layer was chosen.         |
| [No forecast](http://localhost:5181/?mock=full&weather=failed)        | Tap **Suit up** to see the temperature used for a dry day.                 |
| [A large wardrobe](http://localhost:5181/wardrobe?mock=many)          | Filter 120 items or sort them by wear.                                     |
| [An empty wardrobe](http://localhost:5181/wardrobe?mock=empty)        | Tap **Mock data** to download a sample package, then import it on **Add**. |

[More presets](docs/engineering/harness.md#real-and-mock-data) show other weather and other wardrobes.

## Your own wardrobe

SuitUp is an installable web app for one person. The phone layout and offline behavior are
tested in Chromium. Other browsers may skip screen transitions or lose the previous scroll
position when returning to a list.

SuitUp chooses outfits with
[local rules](docs/product/suggestions.md#steps). You don't need an account or an AI service.
Clothes, pictures and history stay in the browser. [Open-Meteo](https://open-meteo.com/) receives
town searches and rounded coordinates for the forecast.

`pnpm dev` opens your own wardrobe at `http://localhost:5180`. Keep that address for real
clothes. On **Add**, enter an item yourself or [import a package](docs/product/import.md) that you
[prepared from photos](docs/product/preparing-a-wardrobe.md).
For a new outfit, start with a clean top, bottom and pair of shoes for the same occasion.

> [!IMPORTANT]
> Each browser profile and address has its own wardrobe. Before changing either or clearing site
> data, open **Settings → Save a backup**. Keep the file somewhere safe.
> [Restore](docs/engineering/data-safety.md#moving-to-another-address) replaces the wardrobes and history at the destination.

## Development

Install Chromium once for the browser tests. Run `pnpm check` while working and `pnpm verify`
before handing over a change.

```sh
pnpm exec playwright install chromium
pnpm verify
```

To try installation and offline use, run `pnpm build` followed by `pnpm preview`. Open the
printed address online once before going offline. The preview has its own storage.

## Project guides

| Topic                                       | Start here                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| How the screens work                        | [Product overview](docs/product/overview.md) · [Design system](docs/design/design-system.md) |
| How a suggestion becomes a saved outfit     | [Architecture](ARCHITECTURE.md) · [Outfit rules](docs/product/suggestions.md)                |
| How to change and test the app              | [Code map](AGENTS.md) · [Checks and mock data](docs/engineering/harness.md)                  |
| Why a choice was made and what's still open | [Decisions](docs/decisions.md) · [Version 1 plan](docs/plans/active/v1.md)                   |
