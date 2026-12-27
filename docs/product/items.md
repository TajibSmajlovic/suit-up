# Items

An item is one piece of clothing, one pair of footwear or one accessory. `src/domain/item-types.ts` lists
the types and `src/domain/item.ts` lists the properties with their values. This page holds what the code
cannot say.

## Layers

Agreed on 2026-12-27. The upper body has three layers with at most one item in each:

- **Base** is always there: a t-shirt or a shirt.
- **Middle** comes when it is needed: a sweater, half-zip, sweatshirt or blazer.
- **Outer** comes when it is needed: a jacket or a coat.

A shirt under a half-zip has to work in the suggestion and on the figure from the start: the shirt collar
stays visible, and a jacket or coat can go over both.

The half-zip is a type of its own so that a suggestion can prefer it over a shirt. This is a proposal.

## Accessories

Agreed on 2026-12-27: hat, scarf, gloves, belt, glasses, watch, bag and umbrella are part of the first
version, and the app suggests them by itself. A cap is a hat with warmth `light`. Glasses are sunglasses.

## Properties

- **Warmth** compares an item with others of its type. A `warm` t-shirt is still cooler than a `light`
  coat. A belt, glasses, watch, bag and umbrella have none.
- **Waterproofing** exists only on jackets, coats and footwear.
- **Formality** tells whether items belong together:

  | Level | Meaning        | Examples                                 |
  | ----- | -------------- | ---------------------------------------- |
  | 1     | Sport and home | sweatshirt, shorts, t-shirt with a print |
  | 2     | Casual         | plain t-shirt, jeans, sneakers           |
  | 3     | Smart casual   | sweater, chinos, ankle boots             |
  | 4     | Business       | shirt, gray trousers, coat               |
  | 5     | Formal         | black oxford shoes, suit                 |

- **Occasions** are the owner's own choice for each item. Formality then checks the whole outfit.
- **Material** is optional and only helps, for example against denim on denim.

## Status

`clean` items can be suggested. `laundry` items wait until they are marked clean. `stored` items stay in
the wardrobe and are never suggested, such as a winter jacket in summer.
