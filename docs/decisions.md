# Decisions

Why the app is the way it is. What it does is in the [product documents](product/overview.md), and this page holds only the
choices that would surprise you there or in the code.

Before you change something that a decision covers:

1. Read its reason. While the reason holds, keep the decision.
2. When it no longer holds, or what stands after "Reopen when" has happened, say so in your report.
3. **With a date, it is the owner's.** Propose the change and wait for the answer. **Without one, it is technical.** Change it
   together with the code, as long as the product stays the same.

Add a decision when no other document explains the choice, with the reason and what was turned down. Replace it when it
changes.

## Product

- **An installable web app, without a server and without an account** (2026-12-27). One person uses it, it works offline,
  and there is nothing to run or pay for. Reopen when somebody else should see the same clothes, or two devices should.
- **No AI in the app** (2026-12-27). There is no key to protect, and no clothes leave the phone. Clothes come in one file
  that Claude prepares outside.
- **No prompt in the app either** (2026-12-29). A screen gave a prompt to take to any AI, for one item. Nobody used it with
  real clothes, and its drawing could not stand on the figure. One new item now comes as a package with one item, or is
  entered by hand.
- **Claude draws the clothes** (2026-12-28). The owner does not want to make drawings with ChatGPT. A drawing of our own also
  brings its place on the figure, and all of them have one style and one light.
- **Three layers and automatic accessories from the first version** (2026-12-27). The owner wears a shirt under a half-zip, and
  wants accessories from the start.
- **Several wardrobes, one of them open** (2026-12-28). Clothes can be in more than one place, and only those at
  hand can be worn.
- **"Again" asks for no reason** (2026-12-25). The owner turned down a "Not this" that asks why. The same goes for preferences
  that the app would learn from such answers.
- **An import changes nothing unasked** (2026-12-28). The owner corrects an item in the app, and the next package must not undo
  it.
- **Text or a picture on the front is a property of its own** (2026-12-28). A printed t-shirt came to work under a blazer,
  because formality alone does not say it.
- **No permanent address yet** (2026-12-28). The clothes are tied to the address of the app, so it is chosen once, and only
  after the owner's explicit yes. Reopen when the owner asks for it.
- **No analytics and no error reporting.** There is one user, and the data is private. Errors show on the screen and in
  `pnpm agent:logs`.

## Look and motion

- **Design G1, one light theme** (2026-12-27). Chosen among drawn directions. The drawings and the background were chosen
  together, so a dark theme would need other drawings.
- **A screen says only what nobody can guess** (2026-12-29). The drawn screens explained every title and showed every
  property of an item, and it read as made by a machine. [The rules](design/design-system.md#what-a-screen-says) came from a
  check of all screens that the owner approved.
- **It moves as an Android app** (2026-12-27). The owner wants a web app that looks and behaves as a native one.
- **Suit up is one motion, from the key to the dressed figure** (2026-12-28). Separate steps looked like jumps. Refine it,
  do not replace it: the owner likes it, wants something unusual, and does not want too much of it.
- **The rails spin like a slot machine** (2026-12-28). It was in design G1, and the owner asked where it went.
- **The Suit up button looks like a real key** (2026-12-28). The owner asked for depth and an answer to the tap, and then chose the
  deep one in a well (2026-12-29). One that tilts to the finger and a coat button that turns were turned down.
- **The red key never becomes "Wore it".** A quick second "Again" would write into the history, and the outfit for
  tomorrow cannot be worn yet.
- **The landing of the key opens the app** (2026-12-29). The owner chose it. Before, the bow tie tied itself while the finished app
  waited, and the weather showed too early. Going straight in and the doors of a wardrobe were turned down.
- **The photo of a piece is one tap away in its sheet** (2026-12-28). Very important to the owner: how the piece really looks.
- **The README image shows some of the owner's real clothes** (2026-12-30). It shows that the drawings come from photos. The owner
  allowed the photos in this one image, also when the repository becomes public.
- **Only the short weather on Today, its place and source behind a tap** (2026-12-29). The owner wants the room for the outfit,
  and the figure grows into it. A row for each hour was turned down.
- **Today is one screen, with everything around the figure** (2026-12-29). The owner asked for no scrolling. The weather and
  Settings use the corners beside the head, which the figure leaves empty. Two rows above a smaller figure, and one
  sentence with menus in it, were turned down.
- **Four tiles above the head choose the day or the night** (2026-12-30). The owner wants an outfit for work and another for the
  evening, today or tomorrow. A list of the four took more room, and a day and a part of the day as two sliders took four
  taps and looked like a filter. There is no morning: rain in the afternoon has to count when one leaves for work.
- **No confirming of a plan** (2026-12-30). The last outfit on the screen is the plan. The history asks the next day when
  "Wore it" was forgotten.
- **No reminder of a backup on Today** (2026-12-29). There is one user, and the row took room from the outfit. Settings has
  the day of the last one. Reopen when the owner asks for it.
- **Back replaces the icon that opened Settings or Filters** (2026-12-30). A second tap in the
  same spot returns to the previous page. The arrow signals navigation. The × dismisses a sheet.
  See [Going back](product/overview.md#going-back).
- **Previous goes round, without a way forward.** One button reaches every outfit shown, and none is lost.
- **The main button of the form is never disabled.** A gray button does not say what is missing. This one says it and opens
  it.
- **The screen change is our own, not the router's.** The router turns both screens into pictures, which lose taps for as
  long as they move.
- **The rails start from the clothes behind the bare figure, measured at the tap.** They are one thing, faded and then awake,
  and an animation in CSS has no state to read.
- **The opening picture is written into `index.html`.** It has to show before the code of the app arrives.

## Suggestions

- **Every combination is tried.** 100 clothes take a fraction of a second. Reopen when it is slow on the phone: see
  [technical debt](plans/tech-debt.md).
- **Outfits with the same base share one chance.** Otherwise a top that goes with many sweaters pushes out one that is worn
  alone.
- **Equally good accessories take turns by a hash of the clothes.** At random, the scarf would change at every look at the
  screen. Stored, it would get old.
- **Recalculate automatic accessories for Today.** They follow the weather, footwear and choices.
  The plan remembers earlier selections for Previous. History records the accessories worn.

- **The second outfit of a day gets another top** (2026-12-30). The top is what people see. A coat, trousers and shoes may
  come again.

## Data

- **Pictures have a store of their own.** A list reads the items without loading every picture.
- **A drawing brings its own place on the figure.** We draw it, so we know where it goes. Fitting it by type would be
  guesswork, with a table to keep.
- **Restore replaces the wardrobe data in one transaction.** This keeps the result faithful to the
  [backup](engineering/data-safety.md#backup). Device settings stay local. A phone with no items
  can still hold places and history, so every restore requires confirmation.
- **A backup is a zip, made with fflate.** It opens on any computer.
- **The history holds the ids of items, not copies.** A new name or drawing shows there too. The cost: a deleted item is only
  a number.
- **The history is stored by day, part of the day and occasion.** A second tap can never save the same outfit twice.
- **Keep device settings separate from backups.** The selected wardrobe and hours outside belong
  to this device. Cached forecasts let Today open immediately, and a plan is over the day after it.
  [Where state lives](../ARCHITECTURE.md#where-state-lives) lists what goes where.
- **Small copies of the pictures are made after each start, not stored.** A new version of the database only for speed is not
  worth the risk to real clothes.
- **The review of a package lives in memory.** The file is still on the phone, and a stored review would need versions of its
  own.
- **Two inputs for a picture, camera and gallery.** The picture picker of Android offers no camera.

## Code and tools

- **Everything written is in English, talk is in Bosnian** (2026-12-27). One language in code, documents and interface.
- **The name is SuitUp** (2026-12-28). It says what the app does. The folder still has the old name, klozet.
- **The whole harness from the start** (2026-12-27). A later feature should take only a few prompts.
- **Separate commands for real and mock clothes** (2026-12-27). It is always clear what is real.
- **TanStack Router and Query, not React Router** (2026-12-27). Typed routes and search, and one ecosystem for screens and
  data. Query also replaces a store of our own: it caches, loads and invalidates.
- **No TanStack Start.** There is nothing to render or run on a server, and the routes would move over.
- **pnpm, TypeScript 7 and the newest stable versions** (2026-12-27). Speed.
- **oxlint and oxfmt, not ESLint and Prettier.** One fast tool that also runs type-aware rules, the TanStack rules and our own.
- **Our own lint rule for boundaries.** Built-in rules cannot say "one feature must not import another" with a message that
  names the fix.
- **Ten rules of React Doctor inside oxlint, not its own command** (2026-12-29). Each catches a mistake that no other check
  saw. The whole tool gave 34 reports, and 31 were not worth a change.
- **React Compiler handles memoization.** It can skip a component. Lint reports many of these
  cases, with a [known gap](plans/tech-debt.md).
- **shadcn components on Base UI, copied in when first used.** We own the code, and unused components do not pile up.
- **One table defines each type's slot, section and weather properties.** The [item schema](../src/domain/item.ts)
  uses it alongside type-specific rules, so a belt cannot have warmth and a coat must have waterproofing.
- **What screens share sits in `-hooks/` and `-components/`, without exceptions** (2026-12-29). Loose files with a dash hid the
  screens among them. One rule for every level is easier to follow and to check.
- **Tests of whole screens are in `tests/screens/`, the others beside the code** (2026-12-29). A screen has no single file to
  stand beside. Moving all tests was turned down: a rule and its test change together.
- **Scoring tests compare outfits, not exact points** (2026-12-29). With exact points, one point more on a main weight failed
  45 tests, and none of them told whether the suggestions got worse.
- **Suit up is in the root route, not in a feature.** It needs the wardrobe, the forecast and the plan together.
- **The security policy is a `<meta>` in the build.** It works at any address, also where the headers of the host cannot be
  set.
