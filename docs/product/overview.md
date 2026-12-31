# Product overview

The morning goal is to decide what to wear in under half a minute. SuitUp suggests one outfit
from the open wardrobe for the occasion and the hours outside. It explains the choice and lets
you keep the pieces you like.

SuitUp runs on one person's phone. It uses [local rules](suggestions.md#steps) to choose outfits.
[Preparing a wardrobe from photos](preparing-a-wardrobe.md) happens outside the app.

## Screens

| Screen   | What you can do                                                                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today    | Pick [a day or a night](suggestions.md#day-and-night), and Work, Going out or Casual. Tap the weather for the forecast, hours outside and wardrobe.   |
| Wardrobe | Browse by section, [filter or sort by wear](items.md#filters), and tap the wardrobe name to switch wardrobes or move clothes.                         |
| Item     | Check the photo, properties and last wear. Edit the item, change its status or [build an outfit around it](suggestions.md#an-outfit-around-one-item). |
| Add      | [Import a package](import.md#the-flow) or [enter an item by hand](items.md#entering-by-hand).                                                         |
| History  | See [what you wore](suggestions.md#history) on each day, open an item, remove an outfit or answer for one that was not confirmed.                     |
| Settings | Set the usual hours outside, manage favorites and pairs, and [save or restore a backup](../engineering/data-safety.md#backup).                        |

### First steps

While the wardrobe is empty, Today shows the bare figure and what it still needs: **Add clothes**, and
**Choose the place** until the wardrobe has one.

### Choosing an outfit

The middle button, **Suit up**, opens Today. It makes a suggestion if the occasion has none yet.
On Today, **Again** asks for another outfit. **Stop** ends the spin early. **Previous** brings back
an [earlier outfit](suggestions.md#the-previous-outfit).

- Tap a piece to **Lock** or **Replace** it. Optional layers and accessories also offer **Leave it out**.
- Open **Adjust** to see why SuitUp added or left out a layer or accessory and change that choice.
- In **Adjust**, save a [favorite outfit or two items to keep apart](suggestions.md#favorites-and-pairs). Manage both in Settings.
- Tap the button above the head to dress for today, tonight, tomorrow or tomorrow night. Each has its own outfit.
- Tap **Wore it** to save an outfit for today or tonight to History. Tomorrow's outfit can be recorded once the day arrives.

The [figure](avatar.md) wears the outfit when every main piece has a drawing with a place on it.
Otherwise the pieces stay on [rails](avatar.md#when-a-drawing-is-missing). An accessory without a
place appears separately.

### Going back

The Back arrow takes the place of the icon that opened Settings or Filters. It stays in reach as
you scroll. Today stays selected in Settings, where changes take effect immediately. Wardrobe stays
selected in Filters, where Back discards pending changes.

From an item, Back returns to Today, History or Wardrobe, whichever opened it. Editing the item
preserves that destination. An item opened directly or added by hand leads back to Wardrobe.

## Rules of the product

An **agreed** rule is settled. A **proposal** is a starting point that the trial may change, so keep each proposed value easy
to change.

| Topic                                      | Document                                        | Status                                                        |
| ------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------- |
| Clothes, wardrobes, layers and accessories | [Items](items.md)                               | Agreed                                                        |
| Choosing an outfit                         | [Suggestions](suggestions.md)                   | Approach agreed. Weights and marked behaviors are proposals.  |
| Bringing clothes in from one file          | [Import](import.md)                             | Agreed                                                        |
| Turning photos into that file              | [Preparing a wardrobe](preparing-a-wardrobe.md) | Agreed                                                        |
| Drawings on the figure                     | [Avatar](avatar.md)                             | Figure approved. Layering and missing drawings are proposals. |
| One word for each thing                    | [Glossary](glossary.md)                         | Working list                                                  |

## Not in the first version

Clothing age, advice on arranging the wardrobe, packing for a trip, sharing with other people,
generating drawings through an API and running a backend are outside the [version 1 plan](../plans/active/v1.md).
