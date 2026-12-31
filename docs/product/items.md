# Items

An item is one piece of clothing, one pair of footwear or one accessory. `src/domain/item-types.ts` lists
the types and `src/domain/item.ts` lists the properties with their values. This page holds what the code
cannot say.

## Wardrobes

Agreed on 2026-12-28. Clothes can be in more than one place, and each place has a wardrobe of its own.

- An item is in exactly one wardrobe. It is moved from its form, or together with others from "Move clothes".
- One wardrobe is open. You choose it by hand, and the app remembers it. The Wardrobe screen, its filters
  and the suggestions use only its clothes.
- A new item goes into the open wardrobe, unless another one is chosen in the form.
- The wardrobe says nothing about the occasion: a shirt in the family home can still be for work.
- A wardrobe has a place, for the [forecast](suggestions.md#forecast). It is optional.
  Type at least two letters to search for a town. Changing the text clears results from the previous search.
- The app always has at least one wardrobe. The first one is named "My wardrobe" and can be renamed.
- Deleting a wardrobe never deletes clothes: you choose where they go, and Undo puts everything back.

### Wear in the wardrobe

Filters offers Least worn first and Most worn first. Each section keeps its place and orders its items by
[days worn](suggestions.md#history) in the last 30 days, then by total days, then by type and name.
The tiles show the recent count while either order is on. Clear the choice to go back to type and name.

## Layers

Agreed on 2026-12-27. The upper body has three layers with at most one item in each:

- **Base** is always there: a t-shirt, long-sleeve top, polo, shirt or turtleneck.
- **Middle** comes when it is needed: a sweater, half-zip, sweatshirt, zip sweatshirt or blazer.
- **Outer** comes when it is needed: a vest, a jacket or a coat.

A shirt under a half-zip has to work in the suggestion and on the figure from the start: the shirt collar
stays visible, and a jacket or coat can go over both.

Agreed on 2026-12-28, from real clothes:

- A **turtleneck** is a base layer, usually worn alone or under a blazer. Other middle layers
  [cost points](suggestions.md#score). A mock neck counts as a turtleneck.
- A **polo** has a collar. One with long sleeves is a polo with more warmth.
- A **long-sleeve top** is a t-shirt with long sleeves, without a collar.
- A **zip sweatshirt** opens all the way. A fleece with a full zip is one too: it is worn like a jacket in mild weather
  and under a winter jacket in the cold, and the middle layer allows both.
- A **blazer** goes over a t-shirt too. The jacket or coat above it needs room at the shoulders and enough length to cover it.
- A **vest** is outerwear without sleeves. SuitUp prefers it on dry days and [penalizes a vest over a blazer](suggestions.md#score).

For work and going out, a **half-zip** goes best over a shirt. For Casual, a sporty half-zip favors a plain t-shirt. A polo can still work.

## Accessories

Agreed on 2026-12-27: hat, scarf, gloves, belt, glasses, watch, bag and umbrella are part of the first
version, and the app suggests them by itself. A cap is a hat with warmth `light`. Glasses are sunglasses.

## Properties

- **Warmth** compares an item with others of its type. A `warm` t-shirt is still cooler than a `light`
  coat. A belt, glasses, watch, bag and umbrella have none.
- **Waterproofing** exists only on vests, jackets, coats and footwear.
- **Formality** tells whether items belong together:

  | Level | Meaning        | Examples                                 |
  | ----- | -------------- | ---------------------------------------- |
  | 1     | Sport and home | sweatshirt, shorts, t-shirt with a print |
  | 2     | Casual         | plain t-shirt, jeans, sneakers           |
  | 3     | Smart casual   | polo, sweater, chinos, ankle boots       |
  | 4     | Business       | shirt, gray trousers, coat               |
  | 5     | Formal         | black oxford shoes, suit                 |

- **Lightness** and **Color intensity** describe the main color in daylight. Automatic uses the usual shade of that color and treats blue denim as neutral.
- **Color role** lets the wearer call a color Background or Accent. Automatic treats vivid colors, muted burgundy and muted teal as accents.
- **Blazer style** describes the cut. Automatic treats formality up to level 3 as soft and the rest as classic. Choose Structured for a firmer shoulder.
- **Denim wash** describes fading on jeans. Leave it on Automatic when unsure. Only a known fade affects a pairing with a blazer.
- **Hood** applies to sweatshirts, zip sweatshirts, jackets, coats and vests. Only a known hood counts when checking for two hoods or choosing a scarf.
- **Occasions** are your own choice for each item. Work, Going out and Casual use the stored values `work`, `date` and `relax` in packages, backups and history. [Style and formality](suggestions.md#style-for-the-occasion) then guide the choice of a whole outfit.
- **Fits over a blazer** applies to jackets and coats. Yes allows the pairing and No rules it out.
  The default, Not sure, costs [points](suggestions.md#score) for a jacket. A coat gets no such
  penalty. Only the wearer can judge the fit reliably from the real garment.
- **Thickness** describes how much space a turtleneck or middle layer needs. Automatic estimates thin, regular or bulky
  from light, medium or warm respectively. A manual choice never changes warmth.
- **Room for layers** describes a jacket or coat. Automatic assumes a slim fit if Fits over a blazer is No.
  Choosing Regular or Roomy can make space for a thick knit, but cannot override No for a blazer.
- **Neckline** applies to sweaters. Automatic is a crew neck, so choose a V-neck or a button neck by hand.
- **Zip style** applies to full-zip sweatshirts. Automatic treats a hood, graphic, visible pattern or formality level 1 as sporty,
  and everything else as plain. Choose Sporty by hand for a fleece. A half-zip has its own type.
- **Pattern** `fine` is for tiny dots or lines that look plain from a distance. It goes with everything, as `solid` does.
- **Text or picture on the front** exists only on tops. It means lettering, a logo larger than a small emblem, or a
  picture that people notice. Such an item stays at home for work when there is another one, and it loses points under a
  blazer. Without the property, the item has none.
- **Material** is optional and only helps, for example against denim on denim.

## Pictures

- **Picture** is required and shows the item everywhere. A drawing looks best, and a photo works until there
  is one. Only a real drawing has a [place on the figure](avatar.md).
- When a picture is lost, the item shows a dashed box with a camera, and "Edit" gives it another one.
- **Photo** is optional and shows how the item looks in reality. Tap the thumbnail on the item page to switch pictures.

Before a picture is stored it is made smaller, up to 1000 px, and loses its hidden data such as the place
where it was taken.

## Entering by hand

The main button always leads forward: it names the first property that is missing and opens it, and becomes
"Save" when nothing is. Changing the type hides the properties that the new type does not have, and keeps
their values in case the type is changed back.

## Filters

Pick the occasion on Wardrobe. In Filters, choose colors, statuses and a [wear order](#wear-in-the-wardrobe).
An item must match every active filter. Either color can match, and any selected status counts.
The color list comes from the open wardrobe.

**Show** applies the choices. **Clear filters** on the Filters screen keeps the occasion and
clears colors, statuses and sorting. **Back** keeps the previous settings.

## Status

`clean` items can be suggested. `laundry` items wait until they are marked clean. `stored` items stay in
the wardrobe and are never suggested, such as a winter jacket in summer.
