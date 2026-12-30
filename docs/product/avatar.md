# Avatar

The outfit of the day stands on a figure, dressed from head to toe. The figure is agreed. What happens when a drawing is
missing, and the order of the layers, are proposals.

`src/domain/figure.ts` decides what the figure wears, in which order, and what is hidden.
`src/features/outfit/figure.tsx` draws it.

## A real drawing has a place on the figure

The figure is 240 × 600 units. An item with a real drawing has `figure`, the place of that drawing in these units:

| Value                | Meaning                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `x`, `y`             | The left and top edge of the picture                                                          |
| `width`, `height`    | Its size. The picture has the same proportions, no background and no empty space around it    |
| `opening`, if needed | The corners of the neck or the open front. The figure cuts this out, so the layer below shows |

- Without `figure`, the picture is a photo or a cut-out of one, and the figure never wears it.
- The app does not fit anything by itself. To move a piece, import its drawing again with another `figure`.
- Everywhere else the whole drawing shows, with the inside of its back in the opening.
- A pair of gloves is one picture with both of them. `figure` is the place of the left one, and the right one goes to the
  same place on the other side.
- The place belongs to one drawing. Another picture, from a package or from the phone, takes it away.

[Preparing a wardrobe](preparing-a-wardrobe.md) says how a piece is drawn. A sharp picture has 4 points for each unit.

## Layers

From the back: footwear, base, bottom, belt, middle, outer, scarf, glasses, hat, gloves, watch, bag, umbrella.

- Under a sweater, a blazer, a jacket or a coat, the sleeves and the shoulders of what is below are hidden. Otherwise they
  show between the arm and the body, or as a thin edge above the shoulder.
- A vest has no sleeves, so those of the top below it show.
- A top tucks into the trousers. A turtleneck covers the waistband and belt unless it has a middle layer over it.
- The cuffs of the gloves go into the sleeve of a jacket or a coat, and over the narrow one of a shirt or a sweater.
- A scarf goes behind the neck, and a boot goes into the trousers.
- The arms of the figure are slimmer than every sleeve and lie inside it, so no skin shows beside one. Compare them when a
  new kind of sleeve is drawn.

## When a drawing is missing

- A main piece without a real drawing keeps the whole outfit on the [rails](../design/design-system.md#motion). A half-dressed
  figure would look like a wrong suggestion. The rails and the accessories below them may scroll, and
  the occasion stays in view.
- An accessory without one stays below the figure, and the figure wears the rest.

## Its size

The figure takes the free height of the screen, from 460 px up to where the names beside it would get less than 88 px. The
button for the day has its own room above, so a hat never touches it.
Today then fits on a phone from 384 × 712 without scrolling, and only a smaller one scrolls. The names begin below the
weather on the left and below Settings on the right. `figureHeightIn` in `src/features/outfit/stage.ts` holds this.

## A tap on a piece

The names stand beside the figure, clothes on the right and accessories mostly on the left. A tap on a name or on the
piece itself opens the [item sheet](overview.md#choosing-an-outfit). The selected piece stays
sharp and visible behind it, even under a coat. The rest of the figure blurs.

The sheet shows the piece alone. "Drawing" and "Photo" change between the drawing and how it looks in reality, and so does
a tap on the picture. The choice also holds for the next piece, until Today is left. An item without a photo has only its
drawing.

## Later

The design sketch includes **Adjust on the figure**
for moving one drawing by hand. Build it only when the owner asks for it. Today's **Adjust** changes
which layers and accessories to wear.
