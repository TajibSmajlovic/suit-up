# Import

Clothes come in one file, a package, and are imported at once. Claude prepares it outside the app:
[Preparing a wardrobe](preparing-a-wardrobe.md). The app itself never talks to an AI.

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
      "name": "Crna kožna jakna",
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

The values are those of `src/domain/item.ts`. The file differs from a stored item in this:

- `drawing` and `photo` are paths inside the zip. The app stores the pictures under its own ids, made smaller.
- `figure`, beside `drawing`, is the [place of the drawing on the figure](avatar.md#a-real-drawing-has-a-place-on-the-figure).
  It can also have an `opening`, such as `[[106, 74], [134, 74], [120, 137]]`. Only a real drawing has `figure`. Without
  `drawing` it is ignored, and one that cannot be read is left out.
- An optional property may be missing or `null`.
- `hasGraphic` is `true` or `false` and says whether a top has
  [text or a picture on the front](items.md#properties). `false` takes it away from an item that has it. Missing leaves it
  as it is.
- Optional [layering properties](items.md#properties) keep their previous values when omitted.
  - `bulk` for turtlenecks and middle layers accepts `thin`, `regular` or `bulky`.
  - `neckline` for sweaters accepts `crew`, `v-neck` or `buttoned`.
  - `zipStyle` for zip sweatshirts accepts `plain` or `sport`.
  - `layerRoom` for jackets and coats accepts `slim`, `regular` or `roomy`. Use the wearer's judgment.
- `fitsOverBlazer` is an optional boolean for jackets and coats. Only include an answer from the wearer.
  A missing answer keeps the existing one. A photo cannot establish how much room the jacket leaves over a blazer.
- `needsReview` lists the properties that Claude was not sure of. The app shows them as questions.
- `id` is a UUID that stays the same in every package. Without one the app can only see that two items are alike, so
  every import asks again.
- There is no status, no wardrobe and no history. A backup is a separate file that holds everything.

A value that the app does not know, such as a new material, is left out and marked for a check. A picture that cannot be
opened is the same as no picture. Only a file without `items.json`, with another `version` or with no items is
refused as a whole.

Pictures need at most 1000 px on the longer side, because the app makes them that small anyway. The limits against a
broken or hostile file are in `src/data/zip-file.ts`.

## The flow

1. The owner picks the file on Add. If it cannot be read, the app says so and the wardrobe stays as it was.
2. The review shows what is new or different. What needs the owner comes first and keeps its place afterwards.
3. "Save 18 items" saves everything that is complete, at any moment. The rest stays on the list.

| On the list                          | What the owner can do                                                      |
| ------------------------------------ | -------------------------------------------------------------------------- |
| Complete                             | Nothing. A tap opens it to change something or leave it out                |
| "Waterproof?": Claude was not sure   | Confirm all its questions with one tap, or open it. Saving counts as a yes |
| Without a picture or a property      | Fill it in. Until then it is not saved                                     |
| Looks like one that the owner has    | Compare them, then skip it or add it as another one                        |
| Different from the one the owner has | Compare them, then keep the old one or take the one from the package       |

An item that is left out or skipped comes back with Undo.

"Use all from the package" takes everything under "Different in the package" at once. Nothing is saved yet: a tap on one of
those items opens it, and "Keep mine" there leaves that one as it was. Items that only look alike still ask, because the
package may mean another one.

The review is only in memory. The owner can look around the app and continue it from Add, and closing the app ends it.
Nothing is lost then: the same package brings back everything that was not saved.

What the owner changes in the wardrobe while the review waits stays. Taking an item from the package changes only the
properties that were different when the owner compared them. When one of those has changed meanwhile, the review asks again.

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

A package can hold items with only `id`, `drawing` and `figure`. It changes the pictures and nothing else.

Names are similar when they share more than half of the words of the shorter one. A picture is different only when
it looks different. An import never changes the history or the status of an item, and never empties a property: what
the package says nothing about stays as the owner has it.

## One item

One new item comes as a package with one item, so it has its drawing and its questions as all others. "Enter it yourself" on
Add opens an empty form for it, with a photo as its picture.
