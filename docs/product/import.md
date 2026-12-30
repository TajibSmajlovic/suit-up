# Import

Use **Add → Import a package** to bring in new clothes or review changes to existing items.
[Prepare a package from photos](preparing-a-wardrobe.md) or make a zip using the format below. To move a whole wardrobe
with its history, use [Settings → Restore](../engineering/data-safety.md#backup).

To try a review with sample clothes, open the [mock app](../../README.md#try-it-locally),
tap **Mock data** and choose the downloaded zip on **Add**. The review shows new items,
possible duplicates and changes to existing items.

## The file

`suitup-package.zip` holds `items.json` and a folder `images/`. The app knows a package by what is in it, because a
phone renames a file that is downloaded twice.

```json
{
  "version": 1,
  "items": [
    {
      "id": "3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713",
      "drawing": "images/black-leather-jacket.png",
      "figure": { "x": 35, "y": 74, "width": 170, "height": 221 },
      "photo": "images/black-leather-jacket-photo.jpg",
      "name": "Black leather jacket",
      "type": "jacket",
      "primaryColor": "black",
      "secondaryColor": null,
      "pattern": "solid",
      "material": "leather",
      "warmth": "medium",
      "formality": 3,
      "waterproofing": "partial",
      "occasions": ["date", "relax"],
      "needsReview": ["warmth", "waterproofing"]
    }
  ]
}
```

[The package parser](../../src/domain/package.ts) accepts partial items. Use the
[glossary](glossary.md) for field values and [Items](items.md#properties) for their meaning.

- `drawing` and `photo` are paths inside the zip. The app stores the pictures under its own ids, made smaller.
- `figure`, beside `drawing`, is the [place of the drawing on the figure](avatar.md#a-real-drawing-has-a-place-on-the-figure).
  It can also have an `opening`, such as `[[106, 74], [134, 74], [120, 137]]`. Only a real drawing has `figure`. Without
  a readable `drawing`, the app ignores `figure` and keeps any existing placement.
- An optional property may be missing or `null`.
- `hasGraphic` is `true` or `false` and says whether a top has
  [text or a picture on the front](items.md#properties). `false` takes it away from an item that has it. Missing leaves it
  as it is.
- For optional [layering properties](items.md#properties), use the
  [field names and values](glossary.md#properties) for that type. Omit a field to keep the existing value.
- `fitsOverBlazer` is an optional boolean for jackets and coats. Only include an answer from the wearer.
  A missing answer keeps the existing one. A photo cannot establish how much room the jacket leaves over a blazer.
- `needsReview` lists the properties to confirm. The app shows them as questions.
- Use a stable UUID for `id`. If it is missing or invalid, the app generates one. If the package
  repeats an ID, only the first occurrence keeps it. Later rows get new IDs.
- The app assigns new items to a wardrobe and sets their status to clean. A package cannot set
  status, wardrobe or wear history.

### When an import fails

The zip needs a readable `items.json` with `version` set to `1` and a nonempty array of item
objects. [The parser](../../src/domain/package.ts) limits the number of items to `MOST_ITEMS`.
[The zip reader](../../src/data/zip-file.ts) limits the file count, individual file size and total
size. SuitUp rejects a broken or oversized package before changing the wardrobe.

A bad field affects only its own item. For example, an unknown material becomes a question in the review.
An unreadable picture counts as missing. The app [resizes pictures](../../src/data/picture-file.ts)
to at most 1000 px on the longer side.

## The flow

1. The owner picks the file on Add. If it cannot be read, the app says so and the wardrobe stays as it was.
2. The review shows what is new or different. What needs the owner comes first and keeps its place afterwards.
3. The **Save** button shows how many items are ready. It saves those items and leaves the rest in the review.

| On the list                          | What the owner can do                                                      |
| ------------------------------------ | -------------------------------------------------------------------------- |
| Complete                             | Save it as is, edit it or leave it out                                     |
| A question such as "Waterproof?"     | Confirm all its questions with one tap, or open it. Saving counts as a yes |
| Without a picture or a property      | Fill it in. Until then it is not saved                                     |
| Looks like one that the owner has    | Compare them, then skip it or add it as another one                        |
| Different from the one the owner has | Compare them, then keep the old one or take the one from the package       |

An item that is left out or skipped comes back with Undo.

"Use all from the package" takes everything under "Different in the package" at once. Nothing is saved yet: a tap on one of
those items opens it, and "Keep mine" there leaves that one as it was. Items that only look alike still ask, because the
package may mean another one.

While the app stays open, **Add → Continue the review** reopens the pending list. Reloading or
closing the app discards unsaved edits and decisions. Import the package again to restart from
its original contents. Items you already saved remain in the wardrobe.

What the owner changes in the wardrobe while the review waits stays. Taking an item from the package changes only the
properties that were different when the owner compared them. When one of those has changed meanwhile, the review asks again.
This includes a field or photo cleared in the review and replaced in the wardrobe. The comparison
shows changed photos and previews each changed placement on the figure.

## Which wardrobe

A package never names a [wardrobe](items.md#wardrobes), because the owner can rename them.

- With more than one wardrobe, the review says where the new clothes go. It starts with the open one, and another
  one can be chosen for the whole package, or for one item on its own page.
- When everything is saved, that wardrobe opens.
- When a wardrobe is deleted while the review waits, what was on its way there goes to the open one.
- An item that is already in the app stays where it is. An import never moves anything.
- "Is this the same item?" looks in all wardrobes and names the one it found, because two homes can have similar
  clothes.
- Clothes from two places come in two packages.

## Importing again

| In the package                                            | The app                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------- |
| A new item                                                | adds it to the review                                                           |
| The same `id`, nothing different                          | skips it, and says how many it skipped                                          |
| The same `id`, something different                        | shows the difference and keeps the owner's version unless the new one is chosen |
| Another `id`, but the same type, color and a similar name | asks "Is this the same item?"                                                   |
| Missing, but in the wardrobe                              | leaves it alone                                                                 |

For an existing item, send just `id`, `drawing` and `figure` to update its drawing and placement.
A new drawing without `figure` removes the old placement.

The [review](../../src/domain/review.ts) compares type, primary color and name. Names match when
they share more than half the words in the shorter name, ignoring case and accents. Pictures are
compared by appearance. An update keeps the item's history, status and any descriptive properties
the package omits. Spaces around text are ignored. If the two colors would match after an
update, the item keeps just the primary color.

## One item

One new item comes as a package with one item, so it has its drawing and its questions as all others. "Enter it yourself" on
Add opens an empty form for it, with a photo as its picture.
