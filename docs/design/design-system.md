# Design system

Use [the running app](../../README.md#try-it-locally) for built screens and
[the theme](../../src/app.css) for exact values. Names of things come from the
[glossary](../product/glossary.md).

## Screens

[Wardrobe, a piece as photo and drawing, Today and Adjust](screens/suitup.png) show the current app at 384 × 832,
with some real clothes and mock weather. [Suit up](screens/suit-up.webp) shows the motion with mock clothes.
For live states, see [the mock presets](../engineering/harness.md#real-and-mock-data).

## Character

Clothes are drawings without a background, with a soft shadow, on a cool pale screen. The clothes bring the color, and
the interface stays neutral around them. The weather is drawn in the same way, small and with its own colors:
`src/features/weather/weather-art.tsx`. One light theme: the drawings and the
background were chosen together.

## Color

- `brand` orange belongs to Suit up, the selected tab and things that need attention. A screen has one
  main action, a filled `primary` button.
- A state is never shown by color alone: add a word or an icon.
- `border` is decoration. The outline of a control uses `input`, which has enough contrast.
- Text has at least 4.5:1, and icons and control outlines at least 3:1.
  `tests/theme/contrast.test.ts` checks every pair, so a new pair gets a row there.

## Shape and space

- Buttons are pills. Cards have radius 24 to 28, tiles 14 to 18, and a sheet 28 at the top.
- Space groups things before a line or a card does. The gap between groups is at least twice the gap inside
  a group. A card never holds another card.
- Text and buttons start 24 px from the edge of the phone, and cards 16 px. In the padding of a screen or a sheet a card
  gets `-mx-2`. `tests/screens/cards.browser.test.tsx` checks it, so a new screen with cards gets a line there.
- Every button has the default height of `Button`. The main one stands out by its color and width.
- Settings has one card for each subject: its name, one short text and its controls. A new subject gets a new card.
- A row that scrolls sideways shows 16 to 32 px of the next item.
- Touch targets are at least 48 × 48 px with 8 px between them.

## Type

One family, Figtree, with the roles in `src/app.css`: title, heading, section, body and nav. Screens are
designed and checked at the normal text size of the phone. Sizes are in rem, so they follow a larger one too.

## What a screen says

Every text answers a question that the rest of the screen leaves open.

- A title, a label and its value stand alone. A sentence below them is for what nobody can guess, as "Compared with other items
  of the same type" below Warmth: `propertyTexts` in `src/lib/copy.ts`.
- A page shows what it is opened for, with the most useful thing first and the rest as short labels with values. The page of an
  item starts with when it was last worn. What only Suit up or an import needs is in its form:
  `src/features/wardrobe/item-details.tsx`.
- A state is said once. In Adjust, a white tile is worn and a pale one is not, so its text gives only the reason:
  `src/features/outfit/choices-sheet.tsx`.
- More than ten words to choose from are grouped under the headings of the wardrobe: `src/features/wardrobe/type-choice.tsx`.

## Words

- Write as people talk, with "isn't", "couldn't" and "you": "None of your clean clothes go together."
- Say what happened, in the fewest words: "Removed from history", "Backup download started".
- A button starts with a verb and says what happens: "Save 18 items", "Leave it out".
- One thing has one name everywhere.
- An error says what to do next, and that nothing was lost when that is true.
- Offer Undo after an action. Ask "Are you sure?" only when it cannot be undone.
- An empty screen says what belongs there and offers one action. Today offers its [first steps](../product/overview.md#first-steps)
  as cards, because it needs both clothes and a place.

## Motion

The app moves as an Android app does. The values are in `src/motion.css`.

[The router](../../src/router.tsx) chooses the transition from the two paths.
[Navigation type](../../src/lib/navigation-type.ts) also decides which tab stays selected.

| Navigation                                            | Motion                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| Between tabs                                          | The old screen fades out, then the new one fades in. Tabs have no order |
| Into a screen that lies on another, as Settings       | It slides in from the right, with the times and curve of Android        |
| Out of it, with Back or its own link                  | The same in reverse                                                     |
| After a Back gesture that Android has animated itself | Nothing more                                                            |
| Between the Wardrobe list and an item                 | The same slide, while its drawing grows into the page or shrinks back   |

`/wardrobe/42` lies on `/wardrobe` by its address. A screen outside the other tabs lies on Today.
The tab beneath the screen stays selected in the bottom navigation.

- **The new screen is live at once.** Only the leaving screen is a picture. A picture takes no taps, so
  everything with a `view-transition-name` is dead until the transition ends: keep names few and
  transitions short.
- The navigation stays still. What belongs to no screen goes beside it, into `above-screens` in
  `src/routes/__root.tsx`.
- Everything that can be pressed gets `press`: it shrinks a little under the finger and springs back.
- Motion inside a screen explains a change: with "Again" only new items come in, with `arrive`, and the others
  stay still. It takes less than 300 ms with ease-out, on `transform`, `scale`, `translate` and `opacity`
  only.
- With reduced motion, a fade replaces every movement.
- On a slide, [replaceScreen](../../src/lib/replace-screen.ts) matches a drawing's `data-grows`
  to an item ID in either path. It skips this step when switching tabs. Opening an item from
  Today or History switches to Wardrobe, while [Back](../product/overview.md#going-back)
  remembers which screen opened it.

Two motions are outside these rules: Suit up and the opening of the app. They share the key, its bow tie and one curve,
`--ease-sheet`.

**Suit up.** It is one motion, and each step hands over to the next. The clothes are the same objects from the first step
to the last. `data-rolling` in `src/motion.css` drives all of it, so a tap in the middle turns it back from where it is.

| Step                                                                                                                                      | Time            |
| ----------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| The key sinks and its bow tie is pulled tight. Both stay so while the app looks for an outfit                                             | At once         |
| The clothes leave the figure for their rails. The rest of the figure, the names and the note fade                                         | 180 ms          |
| The rails roll to the right like a slot machine, and stop one by one from the top with a small overroll. The bow tie gives a tug for each | 0.8 to 1.3 s    |
| Where a rail has stopped, the clothes beside the chosen piece fade, so the outfit appears piece by piece                                  | 200 ms          |
| The key springs up, and the chosen clothes go to the [figure](../product/avatar.md), from the inside out                                  | 540 ms          |
| The names and the note appear, and the accessories come down to their places as the last touch                                            | The last 400 ms |

- A piece comes a little closer than the body and is then pressed on it, `--ease-put-on`. The figure wears it as soon as it
  has landed, one piece after another. If all of them changed at once, the lower ones would show through the coat.
- Every slot of the outfit has a rail with its clothes from the open wardrobe, three to five of them. At rest, only the
  chosen pieces are on the screen, because names are hard to read on blurred clothes.
- When the figure cannot wear the outfit, the chosen pieces stay in the middle of the rails, with their names.
- While the forecast is still on its way, the clothes wait on the rails, and the bow tie keeps tugging.
- The button says "Stop" meanwhile. A tap shows the outfit at once, so nobody has to wait.
- The rail of a locked piece stands still. Accessories have no rails: up to eight more would not fit on the phone.
- Only Suit up and "Suit up with this" spin the rails. Replace, Previous, another occasion, and opening the app show the outfit at once.
- With reduced motion nothing spins. The outfit is simply there.
- The rails show small copies of the pictures, made ahead while the app is open and kept unpacked in memory. A phone takes too
  long to unpack them in full size: the clothes would be invisible for the first third of the spin.

**Before the first tap** for an occasion, the bare figure stands where the outfit will be, with the bow tie of the key on
its neck. So a change of the occasion never leaves an empty screen, and nothing jumps when the clothes come.

Behind it, the clothes of the wardrobe pass slowly from left to right, faded. This is a proposal. They are
on the rails of Suit up, so the screen shows what the key does: a tap wakes them up, and they get their color and roll on
from where they are. `src/features/outfit/passing-clothes.tsx` draws them, and `--passing` in `src/app.css` says how faded.

- Each rail has its own speed, so new neighbors keep meeting. Each time the screen opens, it starts with other clothes.
- After about a minute they rest, so a phone that is left lying does not work forever.
- They come once all their small pictures are ready, one after another, so that they never hold up the opening of the app.
- With reduced motion they stand still.

**The dressed figure stands still.** Its names and the note have to be read, so nothing moves around them for longer than
the last touch.

**The key.** Suit up is the only control with depth: a round face high above a well in the navigation, `suit-up-key`. Under
the finger it sinks almost all the way, and the shadow of the well falls on it. White buttons only have the soft shadow
`shadow-control`, so it is always clear what to press. The key never saves anything: "Again" is tapped many times in a row,
and one tap too many would write into the history. "Wore it" is a button of its own beside it.

- It is down for as long as the app works, so its height says whether the outfit is there.
- The bow tie moves only when something has happened: one tug for each rail that stops. While the app waits for more than
  half a second, as for the forecast, it keeps tugging.

**The opening.** The clothes are ready in about a tenth of a second, so the opening takes 0.6 seconds in all, and each step
causes the next one. `index.html` draws the key before anything else has loaded, and `src/opening.ts` does the rest.

| Step                                                                                             | Time             |
| ------------------------------------------------------------------------------------------------ | ---------------- |
| The navigation rises with the empty well, and the key falls into it from the middle of the phone | 310 ms           |
| The landing presses the key, pulls its bow tie tight, and pushes the navigation down a little    | At the landing   |
| The figure and its names come in                                                                 | The next 240 ms  |
| What stands in the corners comes last: `opens-last`, the weather and Settings                    | 90 ms after them |

- **Nothing of the screen shows before the landing.** `index.html` hides all of `main` until then, so a new part of a screen
  needs nothing for it, whatever its `z-index`. Something that lies in a corner of Today gets `opens-last`.
- The screen takes taps from the start, also while it is hidden.
- There is only one key on the screen: the one of the navigation is hidden until the large one has taken its place.
- The bow tie ties itself only when the app is still loading after 0.4 seconds, and finishes the knot it has started.
- With reduced motion, the app fades in.
- Android shows a still picture first, made from the icon and `background_color`. The motion starts from the same
  bow tie on the same color, so change them together.

## Asking and answering

- **A choice** usually opens a [bottom sheet](../../src/components/ui/sheet.tsx). One value closes
  it at once. Several values have **Done**. The ×, a swipe down, Back, Escape or a tap beside it
  dismisses the sheet. [Hours outside](../../src/features/weather/hours-section.tsx) uses the
  phone's own picker.
- **A detail that is seldom needed**, such as the source of the weather, opens in a small card at the place of the tap:
  `src/components/ui/popover.tsx`. A small arrow shows that it is there.
- **The result of an action** that is not visible by itself is a toast: `showToast`. It holds at most one
  button, stays for 7 seconds, and a new one replaces the old one. Set `stacked` on `BottomActions`
  when the buttons take two rows so the message clears both.
- **A screen that fails** shows `src/routes/-components/screen-error.tsx`: "Try again", and below it a restore of a backup.
- **One of a few values that change often**, such as the occasion, is a slider with a stop for each. Every stop also takes a
  tap.
- **The main action of a long screen** stays above the navigation: `BottomActions`.
- **A way back** uses [BackLink](../../src/components/back-link.tsx). Put the named destination
  at the top left. When an icon at the top right opens the screen, put a ← in its place beside the
  title. Keep the target under the finger during the slide and at the top during scrolling.
  [leaveTo](../../src/lib/leave-to.ts) uses browser history when possible to preserve filters and scroll position.

## States to design and check

One wardrobe, two wardrobes, a long name of a wardrobe, no items, 1 item, 25 items, 100 items, a long name such as "Dark blue cotton shirt with short sleeves", an
item without a drawing (a dashed box with a camera), a screen that failed, a white item, a black item, no place, no forecast, an old
forecast, and no result.

## Decided when needed

The icon of the app is a placeholder. The swatches for dark gray, blue, olive, yellow, teal, light green, taupe and pink were not drawn, so
their `--garment-*` values in `src/app.css` are our own.
