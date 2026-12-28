# Avatar

One drawing per item is enough. The app makes two pictures from it: the sticker for the wardrobe and the
layer that the figure wears. This is a proposal, tried only on 32 of our own sample drawings.

`docs/product/avatar-types.json` holds the placement of every type on a figure of 240 × 600 units. The avatar
feature turns it into code and then owns the values.

## From a drawing to a layer

1. **Cut the background.** Drawings arrive on bright pink, `#FF2FA8`. Take the median color of the edge,
   then clear every pixel connected to the edge that differs from it by less than 26 per channel. On a pale
   background, white clothes disappeared.
2. **Fit** the piece into the `frame` of its type by `fitBy`, and hold it by `anchor`. For `shoulder`, line
   up the first row that is at least 60 % as wide as the piece with `shoulderY`, so a high collar does not
   push the piece down. Gloves have two frames: split the drawing in the middle.
3. **Cut the opening**, a polygon at the neck or front, so that the layer below shows.
4. **Draw by `z`**, lowest first. Under a middle or outer layer, clip the base layer to x 80–160 and
   y 0–274. Without a middle layer the base is tucked in: hidden below y 274 between x 66 and 174.

The sticker is the cut piece with a white edge of 5 % of its size.

Keep the original picture, so a better cutout can be made later without asking for the drawing again.

## Corrections

The screen "Adjust on the figure" changes position, size and opening for one item. They are saved with the
item and applied after the values of the type.

## What is known

Automatic placement covers placement by hand by 97.5 % (median). The cap reaches 82 % and everything else at
least 94 %. The values for `shorts` and `shoes` are derived, because no sample was drawn.

`long-sleeve`, `polo`, `turtleneck`, `zip-sweatshirt` and `vest` came later and have no tested frame yet, so they are not in
`avatar-types.json`. The avatar needs one for each before it can show them.
