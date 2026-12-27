# Design system

The owner chose direction G1. The drawn screens are the source for layout and states, `src/app.css` is the source
for values, and this page holds the rules that neither shows. The drawings are in Bosnian; the app is in
English with words from the [glossary](../product/glossary.md).

## Character

Clothes are drawn stickers with a white edge on a cool pale background. The clothes bring the color, and
the interface stays neutral around them. One light theme: the drawings, their white edges and the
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

`/wardrobe/42` lies on `/wardrobe` by its address. A screen outside the tabs lies on Today.

- **The new screen is live at once.** Only the leaving screen is a picture. A picture takes no taps, so
  everything with a `view-transition-name` is dead until the transition ends: keep names few and
  transitions short.
- The navigation stays still. What belongs to no screen goes beside it, into `above-screens` in
  `src/routes/__root.tsx`.
- Everything that can be pressed gets `press`: it shrinks a little under the finger and springs back.
- Motion inside a screen explains a change: with "Again" only the unlocked items move, and the locked ones
  stay still. It takes less than 300 ms with ease-out, on `transform`, `scale`, `translate` and `opacity`
  only.
- With reduced motion, a fade replaces every movement.
- An item will grow from its drawing in the list into its page: the same `view-transition-name` on both
  drawings, only during that navigation, and unique on the screen. Two equal names cancel the animation.

## States to design and check

No items, 1 item, 20 items, 120 items, a long name such as "Dark blue cotton shirt with short sleeves", an
item without a drawing (a dashed box with a camera), a white item, a black item, no forecast, and no result.

## Decided when needed

Color swatches for the filter need values for dark-gray, blue, olive and yellow; the others are drawn. The
icon of the app is a placeholder.
