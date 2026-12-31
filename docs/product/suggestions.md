# Suggestions

Suit up checks which outfits work, scores them and draws from the strongest candidates.
[Again](#steps) can give a different answer with the same weather and wardrobe. Only
[Wore it](#history) records wear.

The approach is agreed. The weights and thresholds remain proposals until the [trial](../plans/active/v1.md)
ends. [An outfit around one item](#an-outfit-around-one-item) and [Previous](#the-previous-outfit)
also have open questions. For the complete flow, see [Architecture](../../ARCHITECTURE.md#from-suit-up-to-history).

## Where to look

| Part                                 | Where                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------- |
| Scoring weights and thresholds       | [suggestion-rules.ts](../../src/domain/suggestion-rules.ts)               |
| Forecast and hours outside           | [forecast.ts](../../src/domain/forecast.ts)                               |
| Days worn and history                | [worn.ts](../../src/domain/worn.ts)                                       |
| Points of one outfit                 | [outfit-score.ts](../../src/domain/outfit-score.ts)                       |
| What an outfit loses points for      | [outfit-costs.ts](../../src/domain/outfit-costs.ts)                       |
| What counts about one piece          | [outfit-traits.ts](../../src/domain/outfit-traits.ts)                     |
| Choosing an outfit, and other pieces | [suggest.ts](../../src/domain/suggest.ts)                                 |
| Favorites and pairs to keep apart    | [preferences.ts](../../src/domain/preferences.ts)                         |
| Drawing from complete outfits        | [outfit-draw.ts](../../src/domain/outfit-draw.ts)                         |
| Accessories                          | [accessories.ts](../../src/domain/accessories.ts)                         |
| The plan and the actions on Today    | [plan.ts](../../src/domain/plan.ts) and [day.ts](../../src/domain/day.ts) |
| Day and night                        | [moment.ts](../../src/domain/moment.ts)                                   |

## To change a rule or a number

1. Write the outfit that is wrong today as a test that compares it with a better one, in `src/domain/outfit-score.test.ts` for
   points or `src/domain/suggest.test.ts` for the choice. It has to fail.
2. Change the number, or add a rule with its own named number.
3. Run the other tests. One that fails now describes an outfit that was agreed on: ask before you change it.
4. A rule that is new or different gets its sentence here. A tuned number needs none.

## Input

The clothes and [preferences](#favorites-and-pairs) of the open [wardrobe](items.md#wardrobes), the occasion, the locked items, the choice for each layer and accessory,
what was worn lately, and the forecast for the hours outside: the lowest and highest apparent temperature, rain or snow, and the
sky. Pass the forecast and the random number in as arguments to reproduce a choice.

## Steps

1. **Filter.** Keep clean items from the open wardrobe for this occasion. "When there is a choice" means that the item stays
   when nothing else is left.
   - Shorts wait for a warm day (`SHORTS_FROM`), and boots for one that is not (`BOOTS_BELOW`).
   - On a warm day, turtlenecks (`TURTLENECKS_BELOW`), long-sleeve tops and every `warm` base (`WARM_BASES_BELOW`) stay at home
     when there is a choice.
   - In rain or snow, so do vests, and then outerwear and footwear with waterproofing `none`: wet shoes are better than no
     shoes. When no outfit passes that way, every clean jacket, coat and vest may come: a wet coat is better than none.
   - The top and the middle layer of the other outfit on the same day stay at home too, when there is a choice. People have
     seen them, while a coat, trousers or shoes may come again. They also come back when nothing else fits the weather.
   - For work, so do items with [text or a picture on the front](items.md#properties). The weather goes first: on a hot day, a
     t-shirt with text comes before a plain turtleneck.
2. **Combine.** One base, one bottom and one pair of footwear, with an optional middle and outer layer.
   - In cold rain or snow, use an outer layer when one is available unless the wearer left it out.
   - On a warm day (`LAYERS_BELOW`) there is no middle and no outer layer. In warm rain the outer layer is optional, because an
     umbrella covers it.
   - A locked item is fixed in its slot. A layer that is locked or set to Wear is there on a warm day too.
3. **Reject** a combination that is too cold, too warm even without the outer layer, has two strong patterns (`checks`,
   `print`), or has items too far apart in formality (`FORMALITY_CLASH`). A blazer never goes under a jacket or coat marked No for
   [Fits over a blazer](items.md#properties). Two items the wearer keeps apart cannot go together.
   Locks and replacements follow these rules too. Wear can add a layer despite a score warning.
   Fit over a blazer and pairs kept apart still apply.
4. **Score** the rest from 0 to 100.
5. **Prefer comfort.** Among outfits that differ enough, first take good ones (`GOOD_FROM`) with no warning
   for cold or heat. If none pass, take good outfits that may feel warm. If those run out too, keep all
   remaining choices. The same order applies to replacements and automatic layers. Warnings stay visible.
6. **Choose** at random among those close to the best (`CLOSE_TO_BEST`). A better one has a better chance
   (`LESS_LIKELY_AFTER`), and outfits with the same base share theirs. Otherwise a shirt that goes with 14 sweaters would push out
   a turtleneck that is worn alone.
   Among good, comfortable choices, count how often each middle layer, outer layer and pair of footwear appears
   near the best score. A piece with few such combinations gets a better chance in those combinations only.
   `BALANCE` limits the advantage per slot and for the whole outfit. A manual Replace still changes just one main piece.
7. **Add accessories.** Skip an accessory that would bring a pair together. A locked accessory already constrains the main pieces.

"Again" gives an outfit that differs in at least two items (`NEW_PIECES`) from every one already shown, or in one when almost
everything is locked or no outfit with two is left. A single change also wins when it improves the comfort priority in step 5. A change of accessories alone does not count as a new outfit. When everything
has been shown, the round starts over and says so.

A piece from the last three suggestions for this occasion is less likely in the next draw (`REPEAT_COST`, `RECENT_WEIGHTS`), and
footwear shown twice in a row even less (`REPEATED_FOOTWEAR_COST`). It changes only the chance, not the points. Locked pieces cost
nothing.

For the last five suggestions, the draw also discourages the same bottom with the same shoes
and compares visible pieces by type, main color and pattern (`REPEATED_LOOK`). Indoors, the visible top
and bottom still look alike if just the shoes or just the outer layer change. Outdoors, the same coat
or jacket, bottom and shoes hide a change of top. When the pieces differ, repeating the same shades
of top, bottom and footwear still costs a little. Outdoors the outer layer takes the place of the top.
A similar light or dark combination with the same type of top costs less. Only the closest match
in each view counts.

When there is no clean top, bottom or footwear, Today says which one, before anybody taps. When there are clothes but
nothing passes, a message says why: too cold, too warm, or they do not go together. An outfit that is not good comes
with "Not ideal, but it works." It also says when it may feel cold or warm, and which items let water in.

## Score

`POINTS` holds the most that each part can bring:

- **Warmth.** The sum of the items against what the coldest hour needs. In the warmest hour it must not be hot without the outer
  layer. See [Warmth in clo](#warmth-in-clo).
- **Colors.** Neutral colors go with everything. See [Colors](#colors).
- **Formality.** Full when the items are at most one level apart, half for two. Then less when their average misses the target
  of the occasion. See [Formality](#formality).
- **Freshness.** Grows with the days since the item was worn. See [Resting days](#resting-days).

Then the outfit loses points for each of these. The names are in `LOST_POINTS`:

| Reason                                                                                                                                     | Name                         |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| Two hoods on top of each other                                                                                                             | `doubleHood`                 |
| Competing accents on visible layers or on the outer layer and bottom                                                                       | `competingAccents`           |
| A vivid base other than a shirt showing under a blazer                                                                                     | `vividUnderBlazer`           |
| A patterned base showing against a pattern or an accent                                                                                    | `busyCollar`                 |
| A dark full zip blending into the base, or the same color across three plain layers outdoors                                               | `flatLayers`, `flatOutside`  |
| Faded jeans with a classic or structured blazer, or a lighter penalty for slight fading with a structured one                              | `fadedWithTailoring`         |
| A collar under a sporty half-zip for Casual                                                                                                | `collarUnderSportHalfZip`    |
| A light polo under a crew neck for Work, on top of the usual cost                                                                          | `poloUnderCrewForWork`       |
| A blazer under a vest                                                                                                                      | `blazerUnderVest`            |
| A blazer under a jacket marked Not sure. A jacket marked Yes and a coat that allows a blazer lose nothing                                  | `blazerUnderJacket`          |
| Text or a picture on the front of the base, under a blazer                                                                                 | `graphicUnderBlazer`         |
| A turtleneck under another middle layer, or a bulky one under a blazer                                                                     | `turtleneckUnderMiddle`      |
| A casual turtleneck under a blazer unless it is thin                                                                                       | `casualRollNeckUnderBlazer`  |
| A bulky middle layer or turtleneck inside a slim jacket or coat                                                                            | `bulkyUnderSlimOuter`        |
| A half-zip over a light polo on any occasion                                                                                               | `lightPoloUnderHalfZip`      |
| A half-zip over a heavier polo for work or going out                                                                                       | `poloUnderHalfZip`           |
| A half-zip over a t-shirt or long-sleeve top for work or going out                                                                         | `halfZipWithoutCollar`       |
| A sweatshirt or sporty zip sweatshirt for work                                                                                             | `sportswearAtWork`           |
| A plain zip sweatshirt for work, a smaller cost                                                                                            | `plainZipAtWork`             |
| A shirt or polo under either kind of sweatshirt                                                                                            | `collarUnderSweatshirt`      |
| A graphic or visible pattern on a collarless base under a full zip                                                                         | `visibleGraphicUnderZip`     |
| A shirt or polo under a button neck                                                                                                        | `collarUnderButtonNeck`      |
| A collarless base under a V-neck                                                                                                           | `teeUnderVNeck`              |
| A light polo under a crew neck                                                                                                             | `poloUnderCrewNeck`          |
| Light bottoms in near-freezing weather                                                                                                     | `thinBottomInFrost`          |
| Light shoes in near-freezing weather                                                                                                       | `thinShoesInFrost`           |
| A dark base and dark blazer too close in lightness                                                                                         | `lowContrastUnderBlazer`     |
| A lighter base matching the blazer or a light collar matching the knit over it                                                             | `lowContrastCollar`          |
| A dark shirt or polo under a sweater, half-zip or sweatshirt that is not clearly darker: the collar does not stand out                     | `darkCollar`                 |
| One [warm color](#warm-colors) alone                                                                                                       | `loneWarmColor`              |
| Brown footwear with a black bottom                                                                                                         | `brownFootwearWithBlack`     |
| Black footwear, but not sneakers, with a bottom in a warm color                                                                            | `blackFootwearWithWarmColor` |
| Sneakers with `light` warmth on a cold day (`COLD_FEET_BELOW`)                                                                             | `coldSneakers`               |
| In rain or snow, an outer layer and footwear that are not fully waterproof, each on its own. No outer layer counts as waterproofing `none` | `wet`                        |

An outfit never has less than 0 points. A turtleneck under a sweater loses so many that it comes only when both are locked or
nothing else is left for the cold.

An item that is not in the [history](#history) counts as fresh. The note under the occasion leaves freshness out, because it is
about how the clothes go together today.

### Style for the occasion

Among otherwise close outfits, `STYLE_COST` favors a different look for each occasion. These
preferences only cost points. They never reject an outfit, require a layer or change an item's tags.

- **Work** favors quieter shirts, especially under a blazer or coat. With jeans, a soft blazer
  works better than a structured one. Sneakers with jeans lean more casual than either piece alone.
- **Going out** favors a roll neck or polo, a blazer or an accent on the visible top, and boots.
  A plain tee under a blazer works too. A shirt or half-zip leans towards the office. A coat cannot supply the detail missing indoors.
- **Casual** favors jeans or shorts, sneakers and jackets. A blazer, a shirt worn as the top layer,
  trousers, dressier footwear and a coat make the look less relaxed. Under a half-zip at level 1 or 2,
  a tee comes before a shirt or polo.

### Formality

Work and Going out aim for smart casual to business. Casual aims for casual to smart casual
(`FORMALITY_TARGET`). The average counts the main pieces, and every level outside that range costs points
(`POINTS_PER_FORMALITY_LEVEL`).

- **What stays on indoors** matters most for Work, a little less for Going out (`INDOOR_SHARE`). The rest comes from the whole outfit with its outer layer. Casual uses the whole outfit alone.
  The limit for a rejection always looks at the whole outfit.
- **A blazer lifts casual pieces** (`BLAZER_LIFTS`). The base under it and the outer layer over it count as one level more formal,
  as long as they are less formal than the blazer. So a t-shirt (2), a blazer (4), a jacket (2), chinos (3) and ankle boots (3) are
  only one level apart. The bottom, the footwear and the accessories stay as they are.

- **Smart casual combinations** can bring level 2 pieces up to level 3 for scoring at Work or Going out.
  Plain navy or black jeans need a shirt or blazer and an upper half at level 3 or above after the blazer lift.
  Faded jeans get this lift only with a soft blazer.
  A plain full zip over a plain short- or long-sleeve tee needs trousers at level 3 or above.
  Both looks need shoes or boots at level 3 or above. A casual jacket leaves this adjustment indoors only.
  This never changes the clash check or the levels saved in the wardrobe.

### Colors

[`LOOKS`](../../src/domain/suggestion-rules.ts) gives each color a lightness and an intensity.
Blue denim counts as neutral by default. The wearer can adjust these and the [color role](items.md#properties) per item.
A background color leaves space for another accent. Color points shrink by a share (`LOST_COLOR`) for each of these:

- each bright color after the first, and each color that is not neutral after the second
- each item with a pattern after the first. A `fine` pattern looks plain from a distance, so it does not count
- only neutral colors
- a top and a bottom that look like one piece (`SAME_LIGHTNESS`). Dark on dark (`DARK_UP_TO`) costs less, because it is worn on
  purpose
- denim on denim

The top is the middle layer when there is one, because it shows when the outer layer comes off.
A tee hidden by a closed sweater contributes no color or pattern to the color points. The rejection
for two strong patterns still applies. At the neckline, the most noticeable clash counts once.
A collar or a small opening shows less than a full zip, and a blazer shows the most (`BASE_VISIBILITY`).
The neckline is judged indoors too. Two dark colors closer than `SAME_LIGHTNESS` under a blazer
can blend together even when their names differ. A contrasting coat does not change this.

### Warm colors

Brown, beige, olive and taupe look best when another piece has one of them too. An outfit loses points when exactly one
of its main pieces has such a main color, and that piece is the base, the middle layer or the bottom. It loses none when:

- the bottom is denim that is not black, because blue jeans go with warm colors, or
- there is no middle layer and the footwear is sneakers.

### Warmth in clo

Warmth is added up in clo, the unit for insulation of clothing. `CLO` has the value of each type and warmth, with the underwear in
`UNDERWEAR_CLO`, and `neededClo` says what a light walk needs at an apparent temperature.

- Below `FROST_BELOW`, the coldest hour counts at most the warmth of medium trousers and medium boots
  (`WINTER_LOWER_CLO`) from the legs and feet. Extra insulation there cannot make up for a thin top.
  The warmest hour still counts all insulation.
- Far below what the coldest hour needs, a combination is too cold (`TOO_COLD`). Closer to it, points go step by step, and the note
  says that it may feel cold.
- Above it, points go too (`TOO_WARM`).
- In the warmest hour the outer layer is off. What is left must not be far too warm (`TOO_WARM_WITHOUT_OUTER`).
- Without an outer layer there is nothing to take off, so the warmest hour counts only in part (`WARMEST_HOUR_WITHOUT_OUTER`).

People differ. When the trial shows that the outfits are often too cold or too warm, Settings gets "I get cold easily / normal / I get
warm easily", which shifts the temperature.

### Resting days

Freshness grows from `LEAST_FRESH` to full over the `REST_DAYS` of the slot: what is closer to the skin rests longer. The outfit
gets the average of its main pieces. The days count up to the day that the plan is for. A plan for today counts as worn for
what comes after it, until another outfit is confirmed for that part of the day.

An outfit from today or the day before (`NO_REPEAT_DAYS`) does not come again, unless nothing else passes. This also holds when the round starts over.

### Rotation

In the draw among good, comfortable outfits, compare each main piece with the least worn alternative for
its slot on the shortlist. Add up the extra days in the last 30 days across the outfit. Ten extra
days reach the limit of three points in the draw (`ROTATION`). A lock or an only choice has no
alternative and adds nothing. Rotation leaves the outfit score, warnings and shortlist unchanged.

## Favorites and pairs

In **Adjust**, **Add to favorites** saves the main pieces together in this wardrobe. Accessories follow the weather.
**Keep two items apart** lets the wearer select any two pieces, including accessories. Both choices apply to
every occasion in that wardrobe. Undo the last action in the message or remove a favorite or allow a pair in Settings.

- A pair kept apart takes priority over favorites, locks, Wear, Replace and Previous. A conflict between main pieces
  calls for another outfit. For an accessory, SuitUp can keep the main pieces and choose accessories again.
  Saving a pair leaves wear history alone. A favorite containing both pieces can return after the pair is allowed.
- Among good, comfortable outfits within `BALANCE.within` of the best score, a favorite gets a small advantage
  in the draw (`PREFERENCE`). Otherwise, a visible top and bottom worn together on at least two distinct days
  in the last 90 days get a smaller advantage. Only confirmed wear counts for that pair. These advantages
  never add up, change the score or bypass rotation.
- Preferences stay with the wardrobe when items move. They can apply again if the items return.
  [Backups](../engineering/data-safety.md#backup) include them.

## History

"Wore it" saves the outfit with its accessories under today's date, for the day or for the night. The circle on the button fills with a check, and a second tap takes the outfit out again.

- Each item, including an accessory, counts once per calendar day across all occasions. Its page and the sheet on Today
  show the last day, and from the second time also the days in the last 30 including today. The page adds the days
  overall. All counts come from confirmed outfits, so removing or restoring one changes them too. Again never records wear.
- There is one outfit for each occasion of a day and one for each occasion of a night. Another one replaces it, because the
  wearer put on something else. A small moon marks the night. Everything saved before the history knew the night counts for the day.
- The outfit counts as the same when its main pieces are the same. The accessories follow the weather, so they may change
  after the tap.
- The plans for tomorrow have no button yet. It comes in the morning, with the same outfit.
- When an outfit was planned and nothing was confirmed for that part of the day, the history asks the next day: "Did you wear
  this last night?" **Wore it** saves it and **No** drops the plan. It asks for one day only. The outfit comes without
  automatic accessories, because they followed a forecast that is gone. Those put in with Replace or Previous are there.
- The history can remove an outfit, with undo. A deleted item stays counted in its old outfits ("1 item has been deleted
  since"), and an outfit is hidden when all of its items are deleted.

## Accessories

Temperature is the apparent temperature in the coldest hour outside, unless it says otherwise.

| Accessory | Suggested when                                                                                                               | Chosen by                                                                         |
| --------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Hat       | it is cold (`WORN_BELOW`). A cap: sun and a warm day (`CAP_FROM`). On a day for both, the cap comes only without another hat | formality and color                                                               |
| Scarf     | it is cold (`WORN_BELOW`)                                                                                                    | may be the only accent color. A warm color is better when something else has one  |
| Gloves    | it is cold (`WORN_BELOW`)                                                                                                    | formality and color                                                               |
| Belt      | with trousers and jeans                                                                                                      | the same color as shoes or boots. With sneakers, the trousers, [see below](#belt) |
| Glasses   | by day, sunny and without rain                                                                                               | formality and color                                                               |
| Watch     | tagged for this occasion                                                                                                     | a strap in the color of the belt, formality and color                             |
| Bag       | tagged for this occasion                                                                                                     | formality and color                                                               |
| Umbrella  | rain, and the outer layer is not fully waterproof                                                                            | formality and color                                                               |

A hat with `light` warmth is a cap. Accessories too far away in formality (`FORMALITY_CLASH`) stay at home, except for those
against the cold. Two strong patterns never meet here either, and a locked accessory counts for those chosen before it.

**Color.** One accent, a color that is not neutral, is welcome. A second one counts half, and a third one nothing (`ACCENT`).
Belts and hidden tees do not count toward the colors already present. Blue denim is neutral unless the wearer says otherwise.

**Taking turns.** `ACCESSORY_SHARES` holds what each reason brings. Options that are almost as good as the best one
(`AS_GOOD_AS_BEST`) are equally good, and each outfit has its own stable order of them. The rest follow by their points.

Among close accessory choices, pieces worn on more recent days take fewer turns. Only days before
the plan count here so tapping "Wore it" leaves the current accessories in place.

**Scarves.** A high neck or a visible accent favors a quieter scarf. A hood or a high neck favors a less bulky one.
A scarf paired with the same outer layer in the last five outfits of the round also waits.
An automatic scarf that was there in one of the last three suggestions waits. Each plan remembers those
three for each occasion, including gaps. Over a patterned outer layer, a solid or fine scarf goes first. A lock or a manual choice
still wins.

### Belt

With shoes or boots, a belt has their color or stays at home. With sneakers, the main color of the trousers decides
(`BELTS_FOR_BOTTOM`): blue trousers take a blue belt, black and gray ones a black belt, and most others a brown one. A belt that
matches goes before one that does not, and without a match any belt is fine.

### Automatic, Wear, Leave out

In **Adjust**, a white tile means the item is worn. A tap reverses the automatic choice. Tapping
the same tile again returns it to Automatic.

- **Wear** requests a clean item. It prefers the selected occasion and can fall back to another
  one. Fit over a blazer, belt color and clashes between strong accessory patterns still apply.
- **Leave out** removes the layer or accessory. Changing a choice releases the lock on that slot.
- A locked belt favors matching shoes or boots. Sneakers work with any belt color. If no
  compatible footwear is available, the lock stays and the remaining pairs are considered.

## Day and night

The button above the head says what the outfit is for. It opens four tiles: the day and the night of today and of tomorrow,
each with its weather and whether an outfit is picked or worn. One tap chooses and closes.

- **The day** is the [hours outside](#forecast). **The night** is what follows them until midnight. When the hours outside last
  until midnight, there is no night.
- Each of the four has its own plan. Again, Previous, locks and Adjust change only that one. There is nothing to confirm: the
  outfit that is on the screen last is the plan.
- Today opens with the day, and after the hours outside with tomorrow, or with tonight when there is an outfit for it. What
  you choose stays open until midnight or until that part is over.
- A night starts with Going out. A day starts with the last occasion of a day.
- [The second outfit of a day](#steps) gets another top.

## One plan

The plans are in `localStorage`. Each one holds an outfit for each occasion, what is locked, and the choices. A plan is kept
until the end of the next day, so that the [history](#history) can ask about it.

- **Lock** keeps a piece through **Again**. A locked accessory can stay even when the weather changes.
  Main pieces still have to pass the [combination checks](#steps).
- **Replace** releases the lock on that item and cycles through alternatives. Replacing one main
  piece can change the accessories. The other main pieces stay.
- **Leave it out** removes an optional layer or accessory until the choice changes or another plan starts.
- **Suit up with this**, on the page of an item, makes an [outfit around it](#an-outfit-around-one-item).
- **The occasion** is a slider below the outfit. A tap or a drag on it changes the occasion, and so does a swipe to the side
  over the figure.
- **The note** below the figure names in two or three words what matters most, such as "Partly waterproof". The whole
  sentence is in the card behind the weather. A warning is bold.
- **Adjust**, beside the slider, holds the choices and "Unlock all". Its number counts what you have locked or chosen.
- **Previous**, the arrow above Adjust, brings back [the one before](#the-previous-outfit).
- An accessory put in with Replace stays until "Again", unless it is locked. It goes earlier when another main piece ends the
  need for it: no umbrella over a raincoat.
- Today hides an outfit when a main piece is no longer clean or in the open wardrobe.
  Accessories are chosen again from the available items.
- [Suit up](overview.md#choosing-an-outfit) opens the current suggestion from another screen, or makes the first one.

### An outfit around one item

Agreed, but how it behaves in the cases below is a proposal.

The page of an item has "Suit up with this". It locks the item, makes the next outfit and opens Today. From there on it is
a lock as any other: "Again" keeps the item, until it is unlocked. The rules and the points stay the same.

| When                                              | Then                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| The item is not for the chosen occasion           | The occasion changes to the first one that it is for, and a message says so             |
| Something else is locked in its place             | The item takes over that lock                                                           |
| Its layer or accessory was left out               | That choice is taken back                                                               |
| Nothing goes with it and with the other locks     | The other locks are taken off, and a message says so                                    |
| It suits the weather badly, but not impossibly    | The outfit comes, with the usual note that it may feel cold or warm                     |
| No outfit with it passes, or something is missing | Its page stays open and says why. The outfit on Today does not change                   |
| It already is in the only outfit that passes      | Today opens with that outfit, and the item is locked                                    |
| It is in the laundry or stored                    | There is no button. "Mark as clean" or "Take out" brings it                             |
| It is in another wardrobe                         | There is no button, and its page says to open that wardrobe, because its weather counts |

### The previous outfit

Previous shows at once the outfit from before the last "Again", with the pieces that were replaced in it and with its
accessories. The details are a proposal.

- Each tap goes one further back. After the first outfit comes the last one again, so nothing is lost by going back.
- "Again" still gives something new, not one of those already shown. When a round starts over, only the last outfit of
  the old round can be brought back.
- A lock on something that the outfit does not have is taken off, and so is a choice about a layer that it does not keep to.
  Choices about accessories stay.
- Skip an outfit when a main piece is no longer clean, two main pieces must stay apart or the wearer has since ruled out the fit over a blazer.
  Without another outfit there is no arrow. Today also stops showing the incompatible pair. If both pieces were
  locked, keep the outer layer locked and release the blazer for the next suggestion.

## Forecast

Each [wardrobe](items.md#wardrobes) can have its own place. Search for a town or tap **Use my
location**. If the wardrobe has no place yet, Today offers to set one: where the
weather will be, or as one of the [first steps](overview.md#first-steps) while the wardrobe is empty.

**Hours outside** default to 08:00–18:00. Change them in Settings. SuitUp uses the local time at
the wardrobe's place.

- Only the remaining hours of the chosen [day or night](#day-and-night) count.
- Today shows the lowest apparent temperature in that window. Rain and snow count once they
  reach `WET_FROM`. “From” marks the first wet hour and “until” the end of the last.
- Without precipitation, the sky depends on average cloud cover and daylight. A clear sky can
  mean sunny during the day or clear at night.
- Without a usable forecast, Today explains that the suggestion assumes a dry day at
  `ASSUMED_TEMPERATURE` from [the suggestion rules](../../src/domain/suggestion-rules.ts).

The defaults and thresholds are proposals. [outlookFor](../../src/domain/forecast.ts) selects the hours.

The phone keeps the last forecast for each place. [The forecast query](../../src/data/forecast.ts)
requests three days and treats the result as fresh for an hour. If a refresh fails and the saved
forecast still covers the hours outside, Today shows **Old forecast**. Tap it to see when it
arrived and retry. If even one remaining hour is missing, SuitUp uses the dry-day estimate.
For a night that ends at midnight, the last hour needs the precipitation reading at midnight.

### Open-Meteo

[The forecast request](../../src/data/forecast.ts) uses the [hourly API](https://open-meteo.com/en/docs)
for apparent temperature, precipitation, weather code, cloud cover and daylight. Precipitation at
16:00 covers 15:00 to 16:00, so SuitUp pairs that value with the hour starting at 15:00.

- The [weather card](../../src/features/weather/weather.tsx) links to Open-Meteo, its
  [licence](https://open-meteo.com/en/licence) and [GeoNames](https://www.geonames.org/) for town names.
  Open-Meteo asks for a credit beside the displayed data. Check the placement before wider use,
  since Today shows those links only after a tap.
- The [free service terms](https://open-meteo.com/en/terms) cover non-commercial use, request
  limits and log retention. Coordinates can appear in server logs for up to 90 days. See
  [Private data](../engineering/data-safety.md#private-data) for what SuitUp sends.

## Examples

For work, at 4 to 8 °C and in the rain. The tests in `src/domain/outfit-score.test.ts` start from the first one.

| Outfit                                                                              | Result                          |
| ----------------------------------------------------------------------------------- | ------------------------------- |
| Light blue shirt, burgundy sweater, beige chinos, brown ankle boots, black raincoat | as good as it gets              |
| The same without a middle layer, with gray trousers and black shoes                 | good, but it may feel cold      |
| White t-shirt, navy sweater, dark jeans, black oxford shoes, Gore-Tex jacket        | rejected: formality 5 against 2 |
