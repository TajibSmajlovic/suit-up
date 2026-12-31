# Glossary

One word for each thing, in code, documents and the interface. The [package format](import.md#the-file) uses the values in
backticks.

## Product

| Word                      | Meaning                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| item                      | One piece of clothing, one pair of footwear or one accessory                                            |
| wardrobe                  | The clothes in one place. Suit up uses only the **open** one                                            |
| place                     | The town of a wardrobe, for its forecast                                                                |
| hours outside             | The hours of the day that the weather counts for                                                        |
| outfit                    | What is worn together. A **suggestion** is one that the app put together                                |
| base, middle, outer layer | What the upper body wears, [from the inside out](items.md#layers)                                       |
| accessory                 | Everything beside clothes and footwear: hat, scarf, gloves, belt, glasses, watch, bag, umbrella         |
| occasion                  | Work (`work`), Going out (`date`) or Casual (`relax`)                                                   |
| status                    | `clean`, `laundry` or `stored`                                                                          |
| part                      | `day` or `night`. Together with the date it is a **moment**: Today, Tonight, Tomorrow or Tomorrow night |
| plan                      | The outfit of one moment, with everything chosen for it                                                 |
| lock                      | Keep an item through Again                                                                              |
| replace                   | Swap one item, and keep the rest                                                                        |
| choice                    | Wear or Leave out, set by hand in **Adjust** for a layer or an accessory. Automatic is no choice        |
| Again, Previous           | Another outfit, and the one before it                                                                   |
| Suit up with this         | An outfit [around one item](suggestions.md#an-outfit-around-one-item)                                   |
| Wore it                   | Saves the outfit to **History**                                                                         |
| package, review           | The file with new clothes, and the list that shows what it would change                                 |
| backup, restore           | The file with everything, and putting it back                                                           |
| drawing, photo            | The picture of an item, and how it looks in reality                                                     |
| figure                    | The person on Today who wears the outfit                                                                |
| rails                     | The rows of clothes that spin until the outfit is found                                                 |

## Types

| Layer or place | Types                                                                   |
| -------------- | ----------------------------------------------------------------------- |
| Base           | `t-shirt`, `long-sleeve`, `polo`, `shirt`, `turtleneck`                 |
| Middle         | `sweater`, `half-zip`, `sweatshirt`, `zip-sweatshirt`, `blazer`         |
| Outer          | `vest`, `jacket`, `coat`                                                |
| Legs           | `trousers`, `jeans`, `shorts`                                           |
| Feet           | `sneakers`, `shoes`, `boots`                                            |
| Accessories    | `hat`, `scarf`, `gloves`, `belt`, `glasses`, `watch`, `bag`, `umbrella` |

## Properties

[Items](items.md#properties) explains what they mean and which types have them.

| Property                     | Field                            | Values                                                                                   |
| ---------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------- |
| name, type                   | `name`, `type`                   | any text, and one of the [types](#types)                                                 |
| primary and secondary color  | `primaryColor`, `secondaryColor` | one of the [colors](#colors)                                                             |
| pattern                      | `pattern`                        | `solid`, `fine`, `stripes`, `checks`, `print`                                            |
| material                     | `material`                       | `cotton`, `linen`, `wool`, `leather`, `suede`, `denim`, `synthetic`, `gore-tex`, `other` |
| warmth                       | `warmth`                         | `light`, `medium`, `warm`                                                                |
| formality                    | `formality`                      | 1 to 5                                                                                   |
| waterproofing                | `waterproofing`                  | `none`, `partial`, `full`                                                                |
| fits over a blazer           | `fitsOverBlazer`                 | `true`, `false`. Leave it out when nobody knows                                          |
| lightness                    | `lightness`                      | `light`, `medium`, `dark`                                                                |
| color intensity              | `colorStrength`                  | `neutral`, `muted`, `bright`                                                             |
| color role                   | `colorRole`                      | `base`, `accent`                                                                         |
| blazer style                 | `blazerStyle`                    | `soft`, `classic`, `structured`                                                          |
| denim wash                   | `wash`                           | `even`, `lightly`, `faded`                                                               |
| hood                         | `hood`                           | `hooded`, `none`                                                                         |
| thickness                    | `bulk`                           | `thin`, `regular`, `bulky`                                                               |
| neckline                     | `neckline`                       | `crew`, `v-neck`, `buttoned`                                                             |
| zip style                    | `zipStyle`                       | `plain`, `sport`                                                                         |
| room for layers              | `layerRoom`                      | `slim`, `regular`, `roomy`                                                               |
| text or picture on the front | `hasGraphic`                     | `true`, `false`                                                                          |
| occasions                    | `occasions`                      | a list of `work`, `date`, `relax`                                                        |
| brand, purchase date, notes  | `brand`, `purchaseDate`, `notes` | any text, and the date as YYYY-MM-DD                                                     |
| needs review                 | `needsReview`                    | a list of field names                                                                    |

## Colors

`black`, `white`, `gray`, `dark-gray`, `navy`, `blue`, `light-blue`, `green`, `olive`, `brown`, `beige`, `burgundy`, `red`,
`yellow`, `teal`, `light-green`, `taupe`, `pink`
