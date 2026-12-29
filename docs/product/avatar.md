# Avatar

The outfit of the day stands on a figure, dressed from head to toe. The owner approved the figure on 2026-12-28. What happens
when a drawing is missing, and the order of the layers, are proposals.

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

We draw the pieces ourselves and send them in a [package](import.md#the-file). A sharp picture has 4 points for each unit.

## Layers

From the back: footwear, base, bottom, belt, middle, outer, scarf, glasses, hat, gloves, watch, bag, umbrella.

- Under a sweater, a blazer, a jacket or a coat, the sleeves and the shoulders of what is below are hidden. Otherwise they
  show between the arm and the body, or as a thin edge above the shoulder.
- A vest has no sleeves, so those of the top below it show.
- A top is tucked into the trousers. A turtleneck falls over them, unless a sweater or a blazer is over it.
- The cuffs of the gloves go into the sleeve of a jacket or a coat, and over the narrow one of a shirt or a sweater.
- A scarf goes behind the neck, and a boot goes into the trousers.
- The arms of the figure are slimmer than every sleeve and lie inside it, so no skin shows beside one. Compare them when a
  new kind of sleeve is drawn.

## When a drawing is missing

- A piece without a real drawing keeps the whole outfit on the [rails](../design/design-system.md#motion). A half-dressed
  figure would look like a wrong suggestion.
- An accessory without one stays below the figure, and the figure wears the rest.

## Its size

The figure takes the free height of the screen, from 488 px up to where the names beside it would get less than 100 px.
On a phone the page scrolls to the shoes. `figureHeightIn` in `src/features/outfit/stage.ts` holds this.

## A tap on a piece

The names stand beside the figure, clothes on the right and accessories mostly on the left. A tap on a name or on the
piece itself opens the sheet with Lock, Replace and Without. On the figure behind it, the piece is sharp and whole, also
when a coat covers it, and the rest is blurred.

The sheet shows the piece alone. "Drawing" and "Photo" change between the drawing and how it looks in reality, and so does
a tap on the picture. The choice also holds for the next piece, until Today is left. An item without a photo has only its
drawing.

## Later

The design also has a screen "Adjust on the figure", for moving one piece by hand. The owner has not decided about it. The
history still shows drawings in a row.
