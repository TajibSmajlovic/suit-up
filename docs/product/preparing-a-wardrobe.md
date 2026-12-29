# Preparing a wardrobe

How Claude turns photos into clothes in the app, for a whole wardrobe or for one new item. The app only
[imports the result](import.md). Photos, packages and scripts with real clothes stay out of this repository: they are in the
files of the owner's project in Claude, in the folder `import-format/`, one folder for each wardrobe.

## 1. Make a numbered inventory

Look at every photo, and write one row for each item with the properties from [Items](items.md#properties) and their values
from the [glossary](glossary.md). Number the rows, and give the owner the list with small pictures beside the numbers.

- Names are in Bosnian and tell two similar items apart: "Plava košulja, sitne tačke".
- Mark what a photo cannot show: the material, how warm it is, whether it is waterproof. Whether a jacket fits over a blazer is
  never guessed: only the owner knows.
- Photos taken under a lamp in the evening make navy, black and dark gray look alike. Ask about those colors by number, and
  ask for daylight when there are many.
- The same item in two photos is one row.

Done when: the owner has answered every marked row, by number.

## 2. Make the package with photos

Write `items.json` and the pictures as [Import](import.md#the-file) describes. Until there is a drawing, `drawing` is the photo
cut out from its background, without `figure`.

- Each item gets an `id` that is made from a fixed text for that item, as UUID version 5. Running the script again then gives
  the same ids, and the next package changes the items instead of adding them twice. Each wardrobe has a text of its own in
  front.
- Clothes from two places come in two packages.
- `needsReview` holds only what the owner has not answered. Each entry is a question in the app.

## 3. Draw a few and show them

Draw about seven items that differ most: a shirt, a sweater, a coat, trousers, shoes, something with a pattern, something dark.
Show each one beside its photo, and all of them together on the figure.

- A drawing is a picture without a background, from the front, as worn, with a thin outline in a darker shade of its own color, a
  soft gradient and a few simple shadows. No texture and no wrinkles.
- Draw in the units of the figure, 240 × 600, so the place of the drawing is known: that is `figure`.
  [Avatar](avatar.md#a-real-drawing-has-a-place-on-the-figure) has the format, and [Layers](avatar.md#layers) says what
  the figure hides. `src/features/outfit/figure.tsx` has the present shape of the body and of what is hidden, so check sleeves,
  cuffs and collars against it and not against an older script.
- Take the color from the photo in daylight, and compare it with the photo beside it. Clothes of the same cut differ only by it.
- Small lettering, laces and soles are simplified. Say which ones, so that the owner does not take them for mistakes.

Done when: the owner says that the first ones look like the real clothes.

## 4. Draw the rest, and try the package

A package of drawings needs only `id`, `drawing` and `figure` for each item. Everything else stays as the owner has it.

1. Look at every drawing on the figure, alone and in a whole outfit with a coat over it.
2. Import the package with photos, and then the one with drawings, into the mock app: `pnpm agent:start`, `/add?mock=empty`.
   Every item has to come out as complete or with a question that is meant, and the second import as "Different in the package".
3. Send the owner the package. Before the import, the owner saves a backup in Settings. "Use all from the package" then takes all
   drawings at once.

Done when: the review in the mock app shows no "Missing", and the owner has the file.

## One new item

The same steps, with one row and one drawing. Its package has one item with all of its properties.
