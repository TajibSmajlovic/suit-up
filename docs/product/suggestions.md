# Suggestions

Suit up chooses with rules and points, without AI. The approach and the item properties it needs are
agreed. Every number on this page is a proposal until the owner has used it on real clothes. All of them are
named values in `src/domain/suggestion-rules.ts`, so tuning them changes that file and this page.

| Part                                                                | Where                                        |
| ------------------------------------------------------------------- | -------------------------------------------- |
| The numbers                                                         | `src/domain/suggestion-rules.ts`             |
| Points of one outfit                                                | `src/domain/outfit-score.ts`                 |
| Choosing an outfit, and other pieces                                | `src/domain/suggest.ts`                      |
| Accessories                                                         | `src/domain/accessories.ts`                  |
| Again, previous, around one item, lock, replace, without, one's day | `src/domain/plan.ts` and `src/domain/day.ts` |

## Input

The clothes of the open [wardrobe](items.md#wardrobes), the occasion, the locked items, the choice for each accessory, and the forecast for the hours outside:
the lowest and highest apparent temperature, rain or snow, and the sky. The forecast
and the random numbers are arguments, so the same input always gives the same outfit.

## Steps

1. **Filter.** Keep clean items from the open wardrobe for this occasion. Shorts wait for a coldest hour of at least
   18 °C, and boots for one under 20 °C. When there is a choice, turtlenecks stay at home if the warmest hour has 20 °C
   or more, and long-sleeve tops and every `warm` base if the coldest has 18 °C or more. In rain or snow, leave out outerwear and footwear with waterproofing `none`,
   unless there is nothing else: wet shoes are better than no shoes. For work, items with
   [text or a picture on the front](items.md#properties) stay at home when there is a choice. The weather goes first, so on
   a hot day a t-shirt with text comes before a plain turtleneck.
2. **Combine.** One base, one bottom and one pair of footwear, with an optional middle and outer layer. In
   rain or snow the outer layer is required. From 18 °C in the coldest hour there is no middle and no outer layer, and in
   rain the outer layer is only optional, because an umbrella covers it. A locked item is fixed in its slot, and a layer
   that the owner locked or set to Wear is there on a warm day too.
3. **Reject** a combination that is too cold, too warm even without the outer layer, has two strong
   patterns (`checks`, `print`), or has a formality difference of 3 or more. A blazer cannot go under a jacket or
   coat marked No for [Fits over a blazer](items.md#properties). This applies even to locks, replacements and Wear.
4. **Score** the rest from 0 to 100.
5. **Prefer warmth.** Among the outfits that differ enough, first take those with at least 60 points that would
   not warn about the cold. If there are none, keep all the outfits that passed. Use the same order for replacement
   pieces and automatic layers. This does not change the temperature limits or hide a warning.
6. **Choose** at random among those within 10 points of the best in that group. Better ones have a better chance. The chance of each
   outfit is divided by the number of found outfits with the same base. Otherwise a shirt that goes with 14 sweaters would
   push out a turtleneck that is worn alone.
7. **Add accessories.** They never cause an outfit to be rejected.

"Again" gives an outfit that differs in at least two items from every one already shown, or in one when
almost everything is locked or no outfit with two is left. A change of accessories alone does not count as a new outfit.

For the draw only, a piece from the previous suggestion costs 8 points for the middle layer, 6 for the outer layer,
5 for the base or bottom and 4 for footwear. Two suggestions back it costs half, three back a quarter. The costs add
up. Footwear shown twice in a row costs another 6 points on the next draw. Locked pieces cost nothing.
The chance before sharing by base is `exp((points - best - repeat cost) / 4)`.
Only the suggestions for the current occasion count here. Clothes actually worn still have their own resting days.

When everything has been shown, the round starts over and says so.

When there is no clean top, bottom or footwear, Today says which one, before anybody taps. When there are clothes but
nothing passes, a message says why: too cold, too warm, or they do not go together. Under 60 points the outfit comes
with "Not ideal, but it works." It also says when it may feel cold or warm, and which items let water in.

## Score

| Part      | Points | Rule                                                                                                                                           |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Warmth    | 35     | The sum of the items against what the coldest hour needs. In the warmest hour it must not be hot without the outer layer                       |
| Colors    | 25     | Neutral colors go with everything. Points are lost for several bright colors, for a top and bottom that blend together, and for denim on denim |
| Formality | 25     | Full for a difference up to 1, half for 2, then less when the average misses the target for the occasion                                       |
| Freshness | 15     | Grows with days since the item was worn. Tops rest longer than outerwear and footwear                                                          |

Then subtract for each of these:

| Reason                                                                                                                                             | Points |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| A blazer under a vest                                                                                                                              | 15     |
| A blazer under a jacket marked Not sure. A jacket marked Yes or a coat that allows a blazer loses nothing                                          | 8      |
| Text or a picture on the front of the base, under a blazer                                                                                         | 20     |
| A turtleneck under a middle layer. Under a blazer only a `warm` one, because the others are made for it                                            | 40     |
| A half-zip over a polo for work or date                                                                                                            | 4      |
| A half-zip over a t-shirt or a long-sleeve top for work or date                                                                                    | 5      |
| A sweatshirt or zip sweatshirt for work                                                                                                            | 6      |
| A shirt, polo or turtleneck in the same dark primary color as the blazer above it (lightness up to 35)                                             | 5      |
| A dark shirt or polo under a sweater, half-zip, sweatshirt or zip sweatshirt: its lightness is under 55, and the sweater is not at least 12 darker | 7      |
| One warm color alone, [see below](#warm-colors)                                                                                                    | 9      |
| Brown footwear with a black bottom                                                                                                                 | 10     |
| Black footwear, but not sneakers, with a bottom in a warm color                                                                                    | 6      |
| Sneakers with `light` warmth, when the coldest hour is below 5 °C                                                                                  | 14     |
| In rain or snow, an outer layer with waterproofing `partial`, and the same for footwear                                                            | 2.5    |
| In rain or snow, an outer layer with waterproofing `none` or no outer layer, and the same for footwear                                             | 5      |

A blazer makes a casual piece look more formal. The base under it and the outer layer over it count as one level more
formal, as long as they are less formal than the blazer. So a t-shirt (2), a blazer (4), a jacket (2), chinos (3) and
ankle boots (3) are only one level apart. The bottom and the footwear stay as they are. This counts for the points and for
what is rejected in step 3, but not for accessories.

For work and date the target average is 3 to 4, for relax 2 to 3, inclusive. Average the main pieces actually worn,
including the outer layer and the effect of a blazer. For every level outside that range, take 12 points from formality,
in proportion to the distance, down to zero. For work run this calculation twice, including the spread in formality.
The pieces worn indoors contribute 80% of the formality points and the complete outfit contributes 20%.
The rejection limit of 3 still applies to the complete outfit. Date and relax use the complete outfit alone.

An outfit never has less than 0 points. The 40 are so many that a turtleneck comes under a sweater only when the owner locks
both or nothing else is left for the cold.

An item that is not in the [history](#history) counts as fresh. The note under the occasion and "Not ideal, but it works"
leave freshness out, because they are about how the clothes go together today.

Colors are judged on the middle layer too, because it shows when the outer layer comes off.

### Warm colors

Brown, beige, olive and taupe look best when another piece has one of them too. An outfit loses points when exactly one
of its main pieces has such a main color, and that piece is the base, the middle layer or the bottom. It loses none when:

- the bottom is denim that is not black, because blue jeans go with warm colors, or
- there is no middle layer and the footwear is sneakers.

### Warmth in clo

Warmth is added up in clo, the unit for insulation of clothing. The underwear counts as 0.06.

| Type                       | light | medium | warm |
| -------------------------- | ----- | ------ | ---- |
| t-shirt                    | 0.08  | 0.17   | 0.25 |
| long-sleeve                | 0.13  | 0.20   | 0.28 |
| polo                       | 0.10  | 0.18   | 0.27 |
| shirt                      | 0.19  | 0.25   | 0.34 |
| turtleneck                 | 0.25  | 0.34   | 0.45 |
| sweatshirt, zip-sweatshirt | 0.28  | 0.34   | 0.45 |
| sweater, half-zip          | 0.25  | 0.36   | 0.45 |
| blazer                     | 0.25  | 0.33   | 0.40 |
| trousers                   | 0.15  | 0.24   | 0.35 |
| jeans                      | 0.20  | 0.24   | 0.35 |
| shorts                     | 0.06  | 0.08   | 0.11 |
| vest                       | 0.13  | 0.22   | 0.30 |
| jacket                     | 0.30  | 0.60   | 1.05 |
| coat                       | 0.50  | 0.80   | 1.00 |
| sneakers, shoes            | 0.02  | 0.04   | 0.06 |
| boots                      | 0.08  | 0.10   | 0.15 |

Needed for a light walk at apparent temperature `t`: `(33 - t) / 13.5 - 0.5`, kept between 0.25 and 2.2.
A combination is too cold when it is more than 0.8 below that, and too warm when it is more than 0.7 above
it in the warmest hour without the outer layer. Closer than that, points go step by step:

| Compared with what is needed                          | All points up to | None from |
| ----------------------------------------------------- | ---------------- | --------- |
| Less, in the coldest hour                             | 0.3              | 0.8       |
| More, in the coldest hour                             | 0.25             | 1.05      |
| More, in the warmest hour, when an outer layer is off | 0.3              | 1.1       |

The note says that it may feel cold from 0.3 below on.

Without an outer layer there is nothing to take off, so the warmest hour counts too, but only half as much: the points
for warmth go down by at most half because of it.

People differ. When the trial shows that the owner is often cold or warm, Settings gets "I get cold easily / normal / I get
warm easily", which shifts `t`.

### Resting days

Freshness grows from 0.1 to 1 over: base 7 days, middle 4, bottom 3, outer 1, footwear 1. The outfit gets the average
of its main pieces. The days count up to the day that the plan is for, so in the evening they count up to tomorrow.

An outfit from today or the day before does not come again, unless nothing else passes.

## History

"I wore this" saves the outfit with its accessories under today's date. The circle on the button fills with a check, and a second tap takes the outfit out again.

- There is one outfit for each occasion of a day. Another one replaces it, because the owner put on something else.
- The outfit counts as the same when its main pieces are the same. The accessories follow the weather, so they may change
  after the tap.
- The plan for tomorrow has no button yet. It comes in the morning, with the same outfit.
- The history can remove an outfit, with undo. A deleted item stays counted in its old outfits ("1 item was deleted
  since"), and an outfit is hidden when all of its items are deleted.

### Colors

| Kind    | Colors                                                   |
| ------- | -------------------------------------------------------- |
| Neutral | black, white, gray, dark-gray, navy, beige, brown, taupe |
| Muted   | burgundy, olive, light-blue, teal, light-green, pink     |
| Bright  | green, red, yellow, blue                                 |

Blue denim counts as neutral. The 25 points shrink by a share for each of these:

| Reason                                                     | Share |
| ---------------------------------------------------------- | ----- |
| Each bright color after the first                          | 50 %  |
| Each color that is not neutral, after the second           | 25 %  |
| Each item with a pattern after the first                   | 30 %  |
| Only neutral colors                                        | 10 %  |
| Top and bottom are less than 12 apart in lightness, of 100 | 30 %  |
| The same, when both have a lightness up to 35              | 10 %  |
| Denim on denim                                             | 30 %  |

Black, navy, burgundy, dark gray and brown have a lightness up to 35, and dark on dark is worn on purpose. A `fine`
pattern looks plain from a distance, so it does not count as a pattern.

## Accessories

Temperature is the apparent temperature in the coldest hour outside.

| Accessory | Suggested when                                                | Chosen by                                                                         |
| --------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Hat       | below 4 °C. A cap: sun and at least 15 °C in the warmest hour | formality and color                                                               |
| Scarf     | below 8 °C                                                    | may be the only accent color. A warm color is better when something else has one  |
| Gloves    | below 2 °C                                                    | formality and color                                                               |
| Belt      | with trousers and jeans                                       | the same color as shoes or boots. With sneakers, the trousers, [see below](#belt) |
| Glasses   | by day, without rain, cloud cover under 40 %                  | formality and color                                                               |
| Watch     | tagged for this occasion                                      | a strap in the color of the belt, formality and color                             |
| Bag       | tagged for this occasion                                      | formality and color                                                               |
| Umbrella  | rain, and the outer layer is not fully waterproof             | formality and color                                                               |

A hat with `light` warmth is a cap. Accessories 3 or more away in formality stay at home, except for those against the
cold. Two strong patterns never meet here either.

**Taking turns.** Formality and color bring up to half a point each, and a watch in the color of the belt 0.2 more. A
scarf in a [warm color](#warm-colors) gets 0.15 more when something worn has one too. For an automatic scarf, take
0.2 off if it last appeared one suggestion ago, 0.1 two ago or 0.05 three ago. The day plan remembers those last
three scarf choices for each occasion, including gaps. Over a patterned outer layer, prefer a solid or fine scarf
when one is available. A lock or a manual choice still wins.
Options that are at most 0.1 behind the best one are equally good, and each outfit has its own stable order of them.
The rest follow by their points. A watch in a color that is not neutral is as good as one in the color of the
belt, when the outfit has only neutral colors.

### Belt

With shoes or boots, a belt has their color or stays at home. With sneakers, the main color of the trousers decides. A belt that
matches goes before one that does not, and without a match any belt is fine. A belt is never an accent.

| Trousers                                                                      | Belt         |
| ----------------------------------------------------------------------------- | ------------ |
| blue, light-blue, navy, teal                                                  | blue or navy |
| brown, beige, taupe, olive, green, light-green, white, burgundy, yellow, pink | brown        |
| black, gray, dark-gray, red                                                   | black        |

Each accessory, the middle layer and the outer layer have three modes: Automatic follows the rules, Wear always adds
one, and Without never does. Wear prefers an item for this occasion, and takes any clean one when there is none.
A locked black belt means that leather footwear must be black.

## One day

Today keeps one plan, in `localStorage`. It holds an outfit for each occasion, what is locked, and the choices. The next
day starts empty, with the same occasion.

- **Lock** keeps an item through every "Again", and goes before every rule: a locked accessory stays although the day
  does not ask for it or it does not suit the outfit. **Replace** puts the next best item in its place and goes round, while the other clothes stay. The accessories may follow it. **Without** leaves out a layer or an accessory until the next day.
- **Suit up with this**, on the page of an item, makes an [outfit around it](#an-outfit-around-one-item).
- **Adjust**, below the outfit, holds the choices and "Unlock all". Its number counts what the owner has locked or chosen.
- **Previous**, the arrow below the outfit, brings back [the one before](#the-previous-outfit).
- An accessory put in with Replace stays until "Again", unless it is locked.
- An outfit disappears when one of its items is not clean any more, or when another wardrobe is open.
- Suit up on another screen leads to the outfit that is there. Only on Today does it make the next one.

### An outfit around one item

The owner asked for it on 2026-12-28. How it behaves in the cases below is a proposal.

The page of an item has "Suit up with this". It locks the item, makes the next outfit and opens Today. From there on it is
a lock as any other: "Again" keeps the item, until it is unlocked. The rules and the points stay the same.

| When                                              | Then                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| The item is not for the chosen occasion           | The occasion changes to the first one that it is for, and a message says so             |
| Something else is locked in its place             | The item takes over that lock                                                           |
| Its layer or accessory was set to Without         | That choice is taken back                                                               |
| Nothing goes with it and with the other locks     | The other locks are taken off, and a message says so                                    |
| It suits the weather badly, but not impossibly    | The outfit comes, with the usual note that it may feel cold or warm                     |
| No outfit with it passes, or something is missing | Its page stays open and says why. The outfit on Today does not change                   |
| It already is in the only outfit that passes      | Today opens with that outfit, and the item is locked                                    |
| It is in the laundry or stored                    | There is no button. "It is clean" or "Take out" brings it                               |
| It is in another wardrobe                         | There is no button, and its page says to open that wardrobe, because its weather counts |

### The previous outfit

Previous shows at once the outfit from before the last "Again", with the pieces that were replaced in it and with its
accessories. The owner asked for it on 2026-12-28, and the details are a proposal.

- Each tap goes one further back. After the first outfit comes the last one again, so nothing is lost by going back.
- "Again" still gives something new, not one of those already shown. When a round starts over, only the last outfit of
  the old round can be brought back.
- A lock on something that the outfit does not have is taken off, and so is a choice about a layer that it does not keep to.
  Choices about accessories stay.
- Skip an outfit when one piece is no longer clean or the wearer has since ruled out the fit over a blazer.
  Without another outfit there is no arrow. Today also stops showing the incompatible pair. If both pieces were
  locked, keep the outer layer locked and release the blazer for the next suggestion.

## Forecast

Every [wardrobe](items.md#wardrobes) has its own place. The owner finds the town by name or lets the phone say where it is.
Without a place there is no forecast, and Today asks for it.

**Hours outside** are 8:00 to 18:00 until the owner changes them in Settings. Only their weather counts:

- During the day, what is left of them. When they are over, those of tomorrow.
- In the evening, Today has a switch. "Tomorrow" is chosen, and "Tonight" changes to the hours from now to midnight.
- Without a forecast, Suit up dresses for a dry day at 15 °C and says so.
- The large temperature on Today is the coldest of them, because that is what one dresses for: "3°, rain from 15:00".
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
  [GeoNames](https://www.geonames.org/). On Today, a tap on the weather opens a small card with the place and the
  first link, because the owner wants the room for the outfit. Settings has all three. The licence asks for the link next
  to the data, so look at this again before anybody else uses the app.
- It is free for non-commercial use, up to 10,000 calls a day.
- Its server logs may hold coordinates for 90 days, so send them rounded to two decimals (about 1 km).

## Examples to test against

These come from a trial with 20 invented items, work, 4 to 8 °C and rain:

| Outfit                                                                              | Result                          |
| ----------------------------------------------------------------------------------- | ------------------------------- |
| Light blue shirt, burgundy sweater, beige chinos, brown ankle boots, black raincoat | about 100                       |
| The same without a middle layer, with gray trousers and black shoes                 | about 76, rather cold           |
| White t-shirt, navy sweater, dark jeans, black oxford shoes, Gore-Tex jacket        | rejected, formality 5 against 2 |

In the trial, the best outfit at -6 °C for relax had 69 points, because the wardrobe had no real winter jacket.

These examples are tests in `src/domain/outfit-score.test.ts`. The second one loses 3.8 points for average formality at work.
It loses 4 points indoors and 3 with the coat, weighted 80% and 20%. Before tuning warmth and adding the occasion target, the app and the trial gave the same verdict on
184,409 invented outfits, except for 12 that lie exactly on a limit.

The rules for the new types, warm days, the same base, equally good accessories and belts with sneakers were tuned on
2026-12-28 on the properties of the owner's 122 real items, outside the app.

The same day the owner looked at 11 suggestions from the real wardrobe. From that came the text or picture on the front, the
warm colors, the dark collar, the footwear with black and warm bottoms, thin sneakers in the cold, and the warmth of
jackets and coats. Winter jackets came out as cold before, because a warm one counted less than a warm coat. The cases "in
the frost" in the tests hold the points that were agreed for them.

How long one suggestion takes on the owner's Mac, for invented wardrobes:

| Clothes and footwear, without accessories                            | Usually | Slowest |
| -------------------------------------------------------------------- | ------- | ------- |
| 100, some of them in the laundry and not all for the occasion        | 0.01 s  | 0.03 s  |
| 150 of the same kind                                                 | 0.04 s  | 0.08 s  |
| 200 of the same kind                                                 | 0.2 s   | 0.4 s   |
| 100, all clean, for the occasion and in colors that go with anything | 0.3 s   | 0.4 s   |

In the browser with a processor slowed down 6 times, the outfit of 100 mock items was on the screen after about 0.2
seconds. After the changes of 2026-12-28, 150 clothes of the first kind took the same time as before. The unlikely case, 150
that are all clean and go with anything, takes about 3 seconds in cool weather, a fifth more than before, and 1 second
in rain, almost twice as much. It was not measured on a phone. If it is slow there, move it to a web worker.
