# Suggestions

Suit up chooses with rules and points, without AI. The approach and the item properties it needs are
agreed. Every number on this page is a proposal until the owner has used it on real clothes, so keep all of
them together as named values in one file.

## Input

The clothes of the open [wardrobe](items.md#wardrobes), the occasion, the locked items, the choice for each accessory, and the forecast for the hours outside:
the lowest and highest apparent temperature, rain or snow, and the sky. The forecast
and the random numbers are arguments, so the same input always gives the same outfit.

## Steps

1. **Filter.** Keep clean items from the open wardrobe for this occasion. In rain, leave out outerwear and footwear with
   waterproofing `none`.
2. **Combine.** One base, one bottom and one pair of footwear, with an optional middle and outer layer. In
   rain the outer layer is required. A locked item is fixed in its slot.
3. **Reject** a combination that is too cold, too warm even without the outer layer, has two strong
   patterns (`checks`, `print`), or has a formality difference of 3 or more.
4. **Score** the rest from 0 to 100.
5. **Choose** at random among those within 10 points of the best. Better ones have a better chance.
6. **Add accessories.** They never cause an outfit to be rejected.

"Again" gives an outfit that differs in at least two items from every one already shown, or in one when
almost everything is locked. A change of accessories alone does not count as a new outfit.

When nothing passes, say what is missing, such as "No clean waterproof footwear". When the best score is
low, say so instead of presenting the outfit as good. In rain without waterproof items, offer the best
available with a note.

## Score

| Part      | Points | Rule                                                                                                                                           |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Warmth    | 35     | The sum of the items against what the coldest hour needs. In the warmest hour it must not be hot without the outer layer                       |
| Colors    | 25     | Neutral colors go with everything. Points are lost for several bright colors, for a top and bottom that blend together, and for denim on denim |
| Formality | 25     | Full for a difference up to 1, half for 2                                                                                                      |
| Freshness | 15     | Grows with days since the item was worn. Tops rest longer than outerwear and footwear                                                          |

Then subtract 15 for a blazer under a jacket, because it shows below the hem, 5 for a half-zip over a
t-shirt, because it belongs over a shirt, and 5 for each `partial` item in rain.

Colors are judged on the middle layer too, because it shows when the outer layer comes off.

### Warmth in clo

Warmth is added up in clo, the unit for insulation of clothing. The underwear counts as 0.06.

| Type              | light | medium | warm |
| ----------------- | ----- | ------ | ---- |
| t-shirt           | 0.08  | 0.17   | 0.25 |
| shirt             | 0.19  | 0.25   | 0.34 |
| sweatshirt        | 0.28  | 0.34   | 0.45 |
| sweater, half-zip | 0.25  | 0.36   | 0.45 |
| blazer            | 0.36  | 0.42   | 0.48 |
| trousers          | 0.15  | 0.24   | 0.35 |
| jeans             | 0.20  | 0.24   | 0.35 |
| shorts            | 0.06  | 0.08   | 0.11 |
| jacket            | 0.30  | 0.55   | 0.90 |
| coat              | 0.50  | 0.70   | 1.00 |
| sneakers, shoes   | 0.02  | 0.04   | 0.06 |
| boots             | 0.08  | 0.10   | 0.15 |

Needed for a light walk at apparent temperature `t`: `(33 - t) / 13.5 - 0.5`, kept between 0.25 and 2.2.
A combination is too cold when it is more than 0.6 below that, and too warm when it is more than 0.7 above
it in the warmest hour without the outer layer. People differ, so Settings gets "I get cold easily /
normal / I get warm easily", which shifts `t`.

### Resting days

Freshness grows from 0.1 to 1 over: base 7 days, middle 4, bottom 3, outer 1, footwear 1.

### Colors

| Kind    | Colors                                            |
| ------- | ------------------------------------------------- |
| Neutral | black, white, gray, dark-gray, navy, beige, brown |
| Muted   | burgundy, olive, light-blue                       |
| Bright  | green, red, yellow, blue                          |

## Accessories

Temperature is the apparent temperature in the coldest hour outside.

| Accessory | Suggested when                                    | Chosen by                                            |
| --------- | ------------------------------------------------- | ---------------------------------------------------- |
| Hat       | below 4 °C. A cap: sun and at least 15 °C         | formality and color                                  |
| Scarf     | below 8 °C                                        | may be the only accent color                         |
| Gloves    | below 2 °C                                        | formality and color                                  |
| Belt      | with trousers and jeans                           | the same color as shoes or boots. With sneakers, any |
| Glasses   | by day, without rain, cloud cover under 40 %      | formality and color                                  |
| Watch     | tagged for this occasion                          | a strap in the color of the belt first               |
| Bag       | tagged for this occasion                          | formality and color                                  |
| Umbrella  | rain, and the outer layer is not fully waterproof | formality and color                                  |

Each accessory has three modes: Automatic follows this table, Wear always adds one, and Without never does.
A locked black belt means that leather footwear must be black.

## Forecast

Every [wardrobe](items.md#wardrobes) has its own place. The owner finds the town by name or lets the phone say where it is.
Without a place there is no forecast, and Today asks for it.

**Hours outside** are 8:00 to 18:00 until the owner changes them in Settings. Only their weather counts:

- During the day, what is left of them. When they are over, those of tomorrow.
- The title of Today shows the coldest of them, because that is what one dresses for: "3°, rain from 15:00".
- Rain and snow count from 0.2 mm in an hour. "From" is the first such hour and "until" is the end of the last one.
- Without rain or snow, the title says how the sky is: average cloud cover under 40 % is sunny, under 80 % partly
  cloudy.

The hours, 0.2 mm and the two percentages are proposals, as every number on this page.

The last known forecast stays on the phone. A new one is asked for when it is older than an hour. When that fails, Today
shows the old one and says from when it is. It covers three days.

`outlookFor` in `src/domain/forecast.ts` holds these rules.

### Open-Meteo

[Open-Meteo](https://open-meteo.com/en/docs) gives hourly `apparent_temperature`, `precipitation`,
`weather_code`, `cloud_cover` and `is_day` without a key. Checked on 2026-12-28:

- Precipitation is the sum of the hour **before** the given time, so the rain from 15:00 to 16:00 is at 16:00.
  `src/data/forecast.ts` moves it to the hour in which it falls.
- Next to the weather there must be a link "Weather data by Open-Meteo.com" to `https://open-meteo.com/`,
  and somewhere a link to its [CC BY 4.0 licence](https://open-meteo.com/en/licence). The names of towns come from
  [GeoNames](https://www.geonames.org/). Today has the first link, and Settings has all three.
- It is free for non-commercial use, up to 10,000 calls a day.
- Its server logs may hold coordinates for 90 days, so send them rounded to two decimals (about 1 km).

## Examples to test against

These come from a trial with 20 invented items, work, 4 to 8 °C and rain:

| Outfit                                                                              | Result                          |
| ----------------------------------------------------------------------------------- | ------------------------------- |
| Light blue shirt, burgundy sweater, beige chinos, brown ankle boots, black raincoat | about 100                       |
| The same without a middle layer, with gray trousers and black shoes                 | about 63, too cold              |
| White t-shirt, navy sweater, dark jeans, black oxford shoes, Gore-Tex jacket        | rejected, formality 5 against 2 |

At -6 °C for relax, the best outfit had 69 points, because the wardrobe had no real winter jacket.

The trial checked 399,000 combinations of 100 items in 0.25 seconds on a server. It was not measured on a
phone. If it is slow there, move it to a web worker.
