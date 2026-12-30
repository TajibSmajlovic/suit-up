# Product overview

In the morning the owner opens the phone in front of the wardrobe and decides what to wear in under half a
minute. SuitUp knows the clothes, the weather for the hours outside and the occasion, and shows one
outfit with the reason for it.

The app is for one person. It has no account and no AI inside.

**Agreed** in these documents means that the owner said yes. **Proposal** means that it is our starting
point, and the owner may still change it. Build a proposal so that it is one value to change.

## Rules of the product

| Topic                                      | Document                                        | Status                                  |
| ------------------------------------------ | ----------------------------------------------- | --------------------------------------- |
| Clothes, wardrobes, layers and accessories | [Items](items.md)                               | Agreed                                  |
| How an outfit is chosen                    | [Suggestions](suggestions.md)                   | Approach agreed, numbers are a proposal |
| Bringing clothes in from one file          | [Import](import.md)                             | Agreed                                  |
| Turning photos into that file              | [Preparing a wardrobe](preparing-a-wardrobe.md) | Agreed                                  |
| Drawings on the figure                     | [Avatar](avatar.md)                             | Figure approved, details are a proposal |
| The words we use, in English and Bosnian   | [Glossary](glossary.md)                         | Working list                            |

## Screens

| Screen   | What it does                                                                                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today    | Weather, wardrobe, occasion (Work, Going out, Casual), the suggested outfit with the reason, the way back to the previous one, and "Wore it". Everything fits on one screen |
| Suit up  | The middle button, on every screen. It leads to the suggestion, "Again" makes the next one, and "Stop" ends the spin of the clothes                                         |
| Wardrobe | The clothes of the open wardrobe, by section, with filters and sorting by wear. Its title leads to the other wardrobes, and there clothes are moved                         |
| Item     | Drawing, photo, when it was last worn, and the properties worth knowing at a glance. From here an outfit is made around it, or it is edited, sent to the laundry or stored  |
| Add      | Import a package, or enter one item by hand                                                                                                                                 |
| History  | What was worn and when                                                                                                                                                      |
| Settings | The hours usually spent outside, and backup                                                                                                                                 |

On Today, a tap on an item opens a sheet with Lock, Replace and "Leave it out". "Adjust" below the outfit shows what was decided about
layers and accessories, and why. The outfit stands on the [figure](avatar.md) when every
piece has a real drawing, and otherwise on [rails](../design/design-system.md#motion) from head to toe.

The [weather and the occasion](suggestions.md#one-day) stand around the figure, and Settings is always in the top right
corner. On Settings and Filters, the Back arrow takes the place of the icon that opened the screen.
Today stays selected in Settings. Settings saves changes as you make them. Going back from Filters leaves
the wardrobe as it was.

Back stays in reach while scrolling. From an item it returns to the screen that opened it, even after
editing the item. An item opened directly or just added by hand leads back to Wardrobe.

## Not in the first version

Age of clothes, advice on arranging the wardrobe, packing for a trip,
sharing with other people, generating drawings through an API, and a server.
