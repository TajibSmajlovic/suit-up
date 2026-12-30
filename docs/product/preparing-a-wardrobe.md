# Preparing a wardrobe

SuitUp does not turn photos into items. This happens outside the app, and the result is one
[import package](import.md#the-file). Do it yourself with an image editor and a text editor, or give the photos
and this page to an AI assistant that can see pictures and run scripts. The steps are the same for a whole
wardrobe and for [one new item](#one-new-item).

Keep one folder for each wardrobe, outside this repository. Photos, packages and scripts that hold real clothes stay
there.

## 1. Make a numbered inventory

Look at every photo, and write one row for each item with the properties from [Items](items.md#properties) and their values
from the [glossary](glossary.md#properties). Number the rows, and put a small picture beside each number.

- A name tells two similar items apart: "Blue shirt, tiny dots".
- Mark what a photo cannot show: the material, how warm it is, whether it is waterproof. Whether a jacket fits over a blazer is
  never guessed: only the wearer knows.
- Photos taken under a lamp in the evening make navy, black and dark gray look alike. Check those colors in daylight.
- The same item in two photos is one row.

Done when: the wearer has answered every marked row.

## 2. Make the package with photos

Write `items.json` and the pictures as [Import](import.md#the-file) describes. Until there is a drawing, `drawing` is the photo
cut out from its background, without `figure`. This package already works: the clothes can be suggested, and the outfit stays on
the [rails](avatar.md#when-a-drawing-is-missing).

- Make each `id` from a fixed text for that item, as UUID version 5. The next package then changes the items instead of adding
  them twice. Each wardrobe has a text of its own in front.
- Clothes from two places come in two packages.
- Use `needsReview` for uncertain property names, such as `warmth`. The review shows each
  question. A required property with no value still needs an answer before saving.

## 3. Draw a few and compare them

Drawings are optional. They dress the figure, and all clothes then have one style. Draw about seven items that differ most: a
shirt, a sweater, a coat, trousers, shoes, something with a pattern, something dark. Look at each one beside its photo, and at
all of them together on the figure.

- A drawing is a picture without a background, from the front, as worn, with a thin outline in a darker shade of its own color, a
  soft gradient and a few simple shadows. No texture and no wrinkles.
- Draw in the units of the figure, 240 × 600, so the place of the drawing is known: that is `figure`.
  [Avatar](avatar.md#a-real-drawing-has-a-place-on-the-figure) has the format, and [Layers](avatar.md#layers) says what
  the figure hides. `src/features/outfit/figure.tsx` has the present shape of the body and of what is hidden, so check sleeves,
  cuffs and collars against it.
- Take the color from the photo in daylight, and compare it with the photo beside it. Clothes of the same cut differ only by it.
- Simplify small lettering, laces and soles.

`src/assets/drawings/` shows the style. The `viewBox` of each file is its place on the figure.

Done when: the first ones look like the real clothes to the person who wears them.

## 4. Draw the rest, and try the package

A package of drawings needs only `id`, `drawing` and `figure` for each item. Everything else in the wardrobe stays as it is.

1. Look at every drawing on the figure, alone and in a whole outfit with a coat over it.
2. Try both packages in the [mock app](../../README.md#try-it-locally), in a private window so that nothing stays behind. Open
   `/add?mock=empty`, import the package with photos and save the items. Then open the package with drawings in the same tab.
   Items with the same `id` appear as **Different in the package**.
3. In the real wardrobe, save a [backup](../engineering/data-safety.md#backup) first. **Use all from the package** selects the
   changes for review. Check them before tapping **Save**.

Done when: the review in the mock app shows no "Missing", and the clothes are in the wardrobe.

## One new item

The same steps, with one row and one drawing. Its package has one item with all of its properties.
