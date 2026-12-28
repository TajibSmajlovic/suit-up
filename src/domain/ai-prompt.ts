import { ITEM_TYPES, itemTypes, typesWithWeather } from './item-types.ts'
import { COLORS, MATERIALS, OCCASIONS, PATTERNS, WARMTHS, WATERPROOFINGS } from './item.ts'

const list = (values: readonly string[]) => values.join(', ')

const tops = itemTypes.filter((type) => ITEM_TYPES[type].section === 'tops')

/**
 * What the owner sends to an AI with a photo of one item and the style sample. `parseAnswer` reads the first
 * part of the answer. See docs/product/ai-prompt.md.
 */
export const AI_PROMPT = `PART 1: PROPERTIES
Image 1 is a photo of one piece of my clothing. First write one JSON object in a code block that describes it. Use these field names and only the values listed here, spelled exactly like this:
- "name": a short name in Bosnian, for example "Plava košulja"
- "type": ${list(itemTypes)}. A sweater with a short zip at the neck is a half-zip. A sweatshirt or fleece with a full zip is a zip-sweatshirt. A high rolled or mock neck is a turtleneck. A T-shirt with long sleeves is a long-sleeve. A knitted shirt with a collar and a few buttons is a polo, also with long sleeves. Outerwear without sleeves is a vest. A cap is a hat.
- "primaryColor": ${list(COLORS)}
- "secondaryColor": one of the same colours, or null
- "pattern": ${list(PATTERNS)}. Tiny dots or lines that look plain from a distance are fine.
- "material": ${list(MATERIALS)}
- "warmth": ${list(WARMTHS)}. Compare it with other pieces of the same type. An ordinary shirt is medium for a shirt, a thin summer shirt is light, a flannel shirt is warm. A polo with long sleeves is warmer than one with short sleeves. A cap is light. Leave this field out for ${list(typesWithWeather('none'))}.
- "hasGraphic": true or false. True when the front has lettering, a logo larger than a small emblem, or a picture that people notice. Leave this field out unless the type is one of ${list(tops)}.
- "formality": a number from 1 to 5
  1 = sport and home: sweatshirt, shorts, T-shirt with a print
  2 = casual: plain T-shirt, long-sleeve, zip-sweatshirt, vest, jeans, sneakers
  3 = smart casual: polo, turtleneck, sweater, half-zip, chinos, ankle boots
  4 = business: shirt, dress trousers, blazer, coat
  5 = formal: black oxford shoes, suit
- "waterproofing": ${list(WATERPROOFINGS)}. Only for ${list(typesWithWeather('warmth-and-waterproofing'))}.
- "occasions": a list with one or more of ${list(OCCASIONS)}
- "needsReview": a list of the field names you are not sure about, or an empty list

PART 2: DRAWING
Then make the drawing described below. Image 2 is a style sheet with four drawn pieces of clothing.

TASK
Redraw the piece from Image 1 in the drawing style of Image 2.

KEEP FROM IMAGE 1
The type of garment, its real colours, pattern, collar, buttons, zips, pockets, cuffs and length. It must be recognisable as this exact piece. If a detail is not visible in the photo, leave it out. Do not invent anything.

TAKE FROM IMAGE 2
Only the drawing style: a thin outline in a darker shade of the garment's own colour, smooth colour with a soft gradient, and a few simple shadow shapes. No fabric texture, no wrinkles, no photo look. Do not copy the clothes in Image 2.

POSE
Front view, upright and symmetrical, as if worn by an invisible person standing straight. No person, no mannequin, no hanger.
- T-shirts, long-sleeve tops, polos, shirts, turtlenecks, sweaters: sleeves hang down, slightly away from the body, exactly as on the shirt in Image 2. Shirts and polos are buttoned up. The collar of a turtleneck is folded as it is worn.
- Half-zip sweaters: the zip is open down to its end, the collar is folded apart in a V, and the dark inside of the back is visible in the opening. No shirt underneath.
- Zip sweatshirts, vests, jackets and coats: open at the front, with the dark inside of the back visible, as on the jacket in Image 2.
- Blazers: closed with one button, with the dark inside visible in the opening above it.
- Trousers: legs straight and parallel, with a narrow gap between them.
- Shoes: both shoes from the front, side by side, as in Image 2.
- Hats and glasses: straight from the front, as worn, without a head.
- Scarves: looped once around an invisible neck, both ends hanging down in front.
- Gloves: both gloves side by side, fingers pointing down.
- Belts: buckled, only the front part, straight and horizontal, with the buckle in the middle.
- Watches: the dial from the front, with the strap curving away on both sides, as on a wrist.
- Bags: from the front, handles up.
- Umbrellas: closed, upright, handle at the top.

PICTURE
One single piece (or one pair of shoes or gloves), centred, completely visible, with a small margin on every side. Portrait format, 2:3. The background is one flat bright pink, #FF2FA8, right up to the edge of the piece, not the pale background of Image 2. No pink light or tint on the piece itself. No ground shadow, no white border, no text, no watermark, no other objects.
`
