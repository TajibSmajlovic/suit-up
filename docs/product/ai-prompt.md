# The AI prompt for one item

This is the text behind "Copy prompt". Image 1 is the photo of the item and image 2 is the style sample. It
was not tried on any AI yet, so expect to change it after the first trial.

```text
PART 1: PROPERTIES
Image 1 is a photo of one piece of my clothing. First write one JSON object in a code block that describes it. Use these field names and only the values listed here, spelled exactly like this:
- "name": a short name in Bosnian, for example "Plava košulja"
- "type": t-shirt, shirt, sweater, half-zip, sweatshirt, blazer, jacket, coat, trousers, jeans, shorts, sneakers, shoes, boots, hat, scarf, gloves, belt, glasses, watch, bag, umbrella. A sweater with a short zip at the neck is a half-zip. A cap is a hat.
- "primaryColor": black, white, gray, dark-gray, navy, blue, light-blue, green, olive, brown, beige, burgundy, red, yellow
- "secondaryColor": one of the same colours, or null
- "pattern": solid, stripes, checks, print
- "material": cotton, linen, wool, leather, suede, denim, synthetic, gore-tex, other
- "warmth": light, medium or warm, compared with other pieces of the same type. An ordinary shirt is medium for a shirt, a thin summer shirt is light, a flannel shirt is warm. A cap is light. Leave this field out for belt, glasses, watch, bag and umbrella.
- "formality": a number from 1 to 5
  1 = sport and home: sweatshirt, shorts, T-shirt with a print
  2 = casual: plain T-shirt, jeans, sneakers
  3 = smart casual: sweater, half-zip, chinos, ankle boots
  4 = business: shirt, dress trousers, blazer, coat
  5 = formal: black oxford shoes, suit
- "waterproofing": none, partial or full. Only for jacket, coat, sneakers, shoes and boots.
- "occasions": a list with one or more of work, date, relax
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
- Shirts, sweaters, T-shirts: sleeves hang down, slightly away from the body, exactly as on the shirt in Image 2. Shirts are buttoned up.
- Half-zip sweaters: the zip is open down to its end, the collar is folded apart in a V, and the dark inside of the back is visible in the opening. No shirt underneath.
- Jackets and coats: open at the front, with the dark inside of the back visible, as on the jacket in Image 2.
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
```
