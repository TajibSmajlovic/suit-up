# Product overview

In the morning the owner opens the phone in front of the wardrobe and decides what to wear in under half a
minute. SuitUp knows the clothes, the weather for the hours outside and the occasion, and shows one
outfit with the reason for it.

The first version is for one person. It has no account and no AI inside.

**Agreed** in these documents means that the owner said yes. **Proposal** means that it is our starting
point, and the owner may still change it.

## Rules of the product

| Topic                                      | Document                      | Status                                  |
| ------------------------------------------ | ----------------------------- | --------------------------------------- |
| Clothes, wardrobes, layers and accessories | [Items](items.md)             | Agreed                                  |
| How an outfit is chosen                    | [Suggestions](suggestions.md) | Approach agreed, numbers are a proposal |
| Bringing clothes in from one file          | [Import](import.md)           | Agreed, the file after a trial          |
| Drawings on the figure                     | [Avatar](avatar.md)           | Proposal, not tried on AI drawings      |
| The words we use, in English and Bosnian   | [Glossary](glossary.md)       | Working list                            |

## Screens

| Screen   | What it does                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today    | Weather, wardrobe, occasion (work, date, relax), the suggested outfit with the reason, and "I wore this". It reminds of a backup when the last one is old     |
| Suit up  | The middle button, on every screen. It leads to the suggestion, "Again" makes the next one, and "Stop" ends the spin of the clothes                           |
| Wardrobe | The clothes of the open wardrobe, by section, with filters by color, occasion and status. Its title leads to the other wardrobes, and there clothes are moved |
| Item     | Drawing, photo, properties, wardrobe and last worn. From here an item is edited, sent to the laundry, stored or deleted                                       |
| Add      | Import a package, add one item with an AI prompt, or enter it by hand                                                                                         |
| History  | What was worn and when                                                                                                                                        |
| Settings | The hours usually spent outside, and backup                                                                                                                   |

On Today, a tap on an item opens a sheet with Lock, Replace and Without. "What I wear" shows what was decided about
layers and accessories, and why. Until there is a [figure](avatar.md), the outfit stands on
[rails](../design/design-system.md#motion) from head to toe, with the chosen pieces in the middle. The approved
design blurs the rest of the figure instead of opening a sheet, so decide about that with the figure.

The reminder comes with 10 items and no backup, or 30 days after the last one, and stays until there is a new one. These
numbers are a proposal.

## Not in the first version

Age of clothes, advice on arranging the wardrobe, packing for a trip, clothes that are never worn,
sharing with other people, generating drawings through an API, and a server.
