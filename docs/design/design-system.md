# Design system

The owner chose direction G1. The drawn screens are the source for layout and states, `src/app.css` is the source
for values, and this page holds the rules that neither shows. The drawings are in Bosnian; the app is in
English with words from the [glossary](../product/glossary.md).

## Character

Clothes are drawings without a background, with a soft shadow, on a cool pale screen. The clothes bring the color, and
the interface stays neutral around them. One light theme: the drawings and the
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
- A row that scrolls sideways shows 16 to 32 px of the next item.
- Touch targets are at least 48 × 48 px with 8 px between them.

## Type

One family, Figtree, with the roles in `src/app.css`: title, heading, section, body and nav. Sizes are in rem
and follow the text size of the phone, so every screen has to work at 130 %.

## Words

- A button starts with a verb and says what happens: "Save 18 items".
- One thing has one name everywhere.
- An error says what to do next, and that nothing was lost when that is true.
- Offer Undo after an action. Ask "Are you sure?" only when it cannot be undone.
- An empty screen says what belongs there and offers one action.

## Motion

The app moves as an Android app does. The values are in `src/motion.css`.

Changing the screen needs no work: `src/router.tsx` animates every navigation by its addresses.

| Navigation                                            | Motion                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| Between tabs                                          | The old screen fades out, then the new one fades in. Tabs have no order |
| Into a screen that lies on another, as Settings       | It slides in from the right, with the times and curve of Android        |
| Out of it, with Back or its own link                  | The same in reverse                                                     |
| After a Back gesture that Android has animated itself | Nothing more                                                            |
| Into an item and out of it                            | The same slide, while its drawing grows into the page or shrinks back   |

`/wardrobe/42` lies on `/wardrobe` by its address. A screen outside the tabs lies on Today.

- **The new screen is live at once.** Only the leaving screen is a picture. A picture takes no taps, so
  everything with a `view-transition-name` is dead until the transition ends: keep names few and
  transitions short.
- The navigation stays still. What belongs to no screen goes beside it, into `above-screens` in
  `src/routes/__root.tsx`.
- Everything that can be pressed gets `press`: it shrinks a little under the finger and springs back.
- Motion inside a screen explains a change: with "Again" only new items come in, with `arrive`, and the others
  stay still. A tap on Suit up pulls its bow tie tight, with `tighten`. It takes less than 300 ms with ease-out, on `transform`, `scale`, `translate` and `opacity`
  only.
- With reduced motion, a fade replaces every movement.
- A drawing grows when it has `data-grows` with the id of its item, and that id is in one of the two
  addresses. `src/lib/replace-screen.ts` names it only for that navigation, because two equal names on a
  screen cancel the animation.

Two motions are outside these rules: the rails of Suit up and the opening of the app.

**The rails.** Suit up and "Again" spin the outfit like a slot machine, as in the drawing of G1. Every slot of the outfit
has a rail with its clothes from the open wardrobe, three to five of them from head to toe.

- The rails stop one by one from the top, the last one after 1.8 seconds at most. Then the
  [figure](../product/avatar.md) appears in the middle and wears them, the clothes beside it fade and blur, and the names
  appear. When the figure cannot wear the outfit, the chosen pieces stay in the middle themselves.
- The button says "Stop" meanwhile. A tap shows the outfit at once, so nobody has to wait.
- The rail of a locked piece stands still. Accessories have no rails: up to eight more would not fit on the phone.
- Only Suit up and "Suit up with this" spin the rails. Replace, Previous, another occasion, and opening the app show the outfit at once.
- With reduced motion nothing spins. The outfit is simply there.
- The rails show small copies of the pictures, made ahead while the app is open. In their full size, the clothes were
  invisible for the first third of the spin.

**The opening.** The bow tie of the icon ties itself and lands on Suit
up, in under a second. `index.html` draws it before anything else has loaded, and `src/opening.ts` ends it.

- Android shows a still picture first, made from the icon and `background_color`. The motion starts from the same
  bow tie on the same color, so change them together.
- It never makes anyone wait: the first screen shows behind it as soon as it is ready, and takes taps through it.

## Asking and answering

- **A choice** opens a sheet from the bottom: `src/components/ui/sheet.tsx`. One value closes it at once, and
  several values have "Done". A swipe down, Back, Escape and a tap beside it close it.
- **The result of an action** that is not visible by itself is a toast: `showToast`. It holds at most one
  button, stays for 7 seconds, and a new one replaces the old one. It never covers the main action.
- **A reminder** that is worth an interruption is one row on Today, with what is wrong and the way to fix it. It goes
  away when that is done.
- **A screen that fails** shows `src/routes/-screen-error.tsx`: "Try again", and below it a restore of a backup.
- **The main action of a long screen** stays above the navigation: `BottomActions`.
- **A way back** is a `BackLink`. It goes back in the history when it can, so the list keeps its filters and
  its place.

## States to design and check

One wardrobe, two wardrobes, a long name of a wardrobe, no items, 1 item, 25 items, 100 items, a long name such as "Dark blue cotton shirt with short sleeves", an
item without a drawing (a dashed box with a camera), a screen that failed, a white item, a black item, no place, no forecast, an old
forecast, and no result.

## Decided when needed

The icon of the app is a placeholder. The swatches for dark gray, blue, olive, yellow, teal, light green, taupe and pink were not drawn, so
their `--garment-*` values in `src/app.css` are our own.
