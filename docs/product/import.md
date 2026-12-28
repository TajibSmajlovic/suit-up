# Import

Agreed on 2026-12-27: all clothes come in one file and are imported at once. Claude prepares the file from
the owner's photos and drawings in chat. The app itself never talks to an AI.

The format gets locked after a trial with real drawings.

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

- `drawing` and `photo` are paths inside the zip. The app stores the pictures under its own ids.
- An optional property may be missing or `null`.
- `needsReview` lists the properties the AI was unsure of. The app highlights them until the owner confirms.
- There is no status and no history. A backup is a separate file that holds everything.

A single item pasted from an AI is one of these objects without `id`, `drawing` and `photo`.

## The flow

1. The owner picks the file. If it cannot be read, the app says so and the wardrobe stays as it was.
2. A review list shows every item. One without a drawing or a required property stays on the list to be
   completed, and the others can be saved at once.
3. One tap saves all complete items.

## Which wardrobe

Proposal. A package never names a [wardrobe](items.md#wardrobes), because the owner can rename them.

- The review list says where the clothes go. It starts with the open wardrobe, and another one can be chosen for
  the whole package or for one item.
- An item that is already in the app stays where it is. An import never moves anything.
- "Is this the same item?" looks in all wardrobes and names the one it found, because two homes can have similar
  clothes.
- Clothes from two places come in two packages.

## Importing again

Proposal. The `id` of an item stays the same in every package.

| In the package                                            | The app                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------- |
| A new item                                                | adds it to the review list                                                      |
| The same item, unchanged                                  | skips it                                                                        |
| The same item, changed                                    | shows the difference and keeps the owner's version unless the new one is chosen |
| Another `id`, but the same type, color and a similar name | asks "Is this the same item?"                                                   |
| Missing, but in the wardrobe                              | leaves it alone                                                                 |

An import never changes the history or the status of an item.

## One item

"Copy prompt" gives the text in [the AI prompt](ai-prompt.md). The owner sends it to an AI with a photo and the
style sample, then picks the drawing and pastes the properties. By hand, the same properties are chosen from
lists.
