import { describe, expect, test } from 'vitest'

import { chooseAccessories } from './accessories.ts'
import type { Color, Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import type { Outfit } from './outfit.ts'
import type { Situation } from './situation.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  idsOf,
  lightBlueShirt,
  namesOf,
  whiteTShirt,
} from './test-clothes.ts'

const woolHat = clothes('wool hat', { type: 'hat', warmth: 'warm' })
const cap = clothes('cap', { type: 'hat', warmth: 'light' })
const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })
const gloves = clothes('gloves', { type: 'gloves', warmth: 'medium' })
const blackBelt = clothes('black belt', { type: 'belt' })
const brownBelt = clothes('brown belt', { type: 'belt', primaryColor: 'brown' })
const sunglasses = clothes('sunglasses', { type: 'glasses' })
const steelWatch = clothes('steel watch', { type: 'watch', primaryColor: 'gray' })
const brownWatch = clothes('brown watch', { type: 'watch', primaryColor: 'brown' })
const bag = clothes('bag', { type: 'bag', occasions: ['work'] })
const umbrella = clothes('umbrella', { type: 'umbrella' })

const items = [
  woolHat,
  cap,
  scarf,
  gloves,
  blackBelt,
  brownBelt,
  sunglasses,
  steelWatch,
  brownWatch,
  bag,
  umbrella,
]

const outfit: Outfit = { base: lightBlueShirt, bottom: beigeChinos, footwear: brownBoots }

const sunny: Weather = { coldest: 15, warmest: 20, sky: 'sunny' }
const cloudy: Weather = { ...sunny, sky: 'cloudy' }
const rainy: Weather = { ...cloudy, wet: { kind: 'rain', from: 8, to: 18 } }

function accessoriesFor(changes: Partial<Situation> = {}, worn = outfit) {
  const situation: Situation = {
    items,
    occasion: 'work',
    weather: cloudy,
    worn: [],
    seenTops: [],
    choices: {},
    locked: [],
    ...changes,
  }

  return namesOf(chooseAccessories(worn, situation, []))
}

describe('automatic accessories', () => {
  test('a hidden tee leaves room for the scarf to add color', () => {
    const olive = clothes('olive scarf', { type: 'scarf', primaryColor: 'olive', warmth: 'medium' })
    const green = clothes('green scarf', { type: 'scarf', primaryColor: 'green', warmth: 'medium' })
    const tee = clothes('green tee', { type: 't-shirt', warmth: 'light', primaryColor: 'green' })
    const sweater = clothes('plain sweater', { type: 'sweater', warmth: 'medium' })
    const cold = { weather: { ...cloudy, coldest: 4 }, items: [olive, green] }
    const look = { ...outfit, middle: sweater, base: tee }
    expect(accessoriesFor(cold, look)).toEqual(['olive scarf'])
    expect(
      accessoriesFor(cold, {
        ...look,
        middle: { ...sweater, primaryColor: 'green' },
        bottom: { ...beigeChinos, colorRole: 'accent' },
      }),
    ).toEqual(['green scarf'])
  })

  test('a striped coat gets a plain scarf, unless there is no choice or a scarf is locked', () => {
    const checked = clothes('checked scarf', {
      type: 'scarf',
      warmth: 'warm',
      primaryColor: 'brown',
      pattern: 'checks',
    })
    const coat: Outfit = { ...outfit, outer: { ...blackRaincoat, pattern: 'stripes' } }
    const cold = { weather: { ...cloudy, coldest: 4 }, items: [checked, scarf] }

    expect(accessoriesFor(cold, coat)).toEqual(['scarf'])
    expect(accessoriesFor({ ...cold, items: [checked] }, coat)).toEqual(['checked scarf'])
    expect(accessoriesFor({ ...cold, locked: idsOf(checked) }, coat)).toEqual(['checked scarf'])
    expect(
      chooseAccessories(
        coat,
        { ...cold, choices: {}, locked: [], worn: [], seenTops: [], occasion: 'work' },
        idsOf(checked),
      ),
    ).toEqual([checked])
  })

  test.each([
    { coldest: 9, worn: [] },
    { coldest: 7, worn: ['scarf'] },
    { coldest: 3, worn: ['wool hat', 'scarf'] },
    { coldest: 1, worn: ['wool hat', 'scarf', 'gloves'] },
  ])('at $coldest° against the cold: $worn', ({ coldest, worn }) => {
    const weather = { ...cloudy, coldest }

    expect(accessoriesFor({ weather, items: [woolHat, cap, scarf, gloves] })).toEqual(worn)
  })

  test('the sun asks for a cap and sunglasses', () => {
    expect(accessoriesFor({ weather: sunny })).toEqual(
      expect.arrayContaining(['cap', 'sunglasses']),
    )
    expect(accessoriesFor()).not.toContain('sunglasses')
  })

  test('the belt has the color of the footwear, and the watch that of the belt', () => {
    expect(accessoriesFor()).toEqual(['brown belt', 'brown watch', 'bag'])
    expect(accessoriesFor({}, { ...outfit, footwear: blackShoes })).toContain('black belt')
  })

  test('the umbrella stays at home when the coat keeps the rain out', () => {
    expect(accessoriesFor({ weather: rainy })).toContain('umbrella')
    expect(accessoriesFor({ weather: rainy }, { ...outfit, outer: blackRaincoat })).not.toContain(
      'umbrella',
    )
  })

  test('the bag is only for its occasion', () => {
    expect(accessoriesFor({ occasion: 'relax' })).not.toContain('bag')
  })
})

describe('an accessory suits the outfit', () => {
  const cold = { ...cloudy, coldest: 7 }
  const checkedChinos: Item = { ...beigeChinos, pattern: 'checks' }

  test('with one strong pattern at most', () => {
    const choice = [
      clothes('checked scarf', { type: 'scarf', warmth: 'medium', pattern: 'checks' }),
    ]

    expect(accessoriesFor({ items: choice, weather: cold })).toEqual(['checked scarf'])
    expect(
      accessoriesFor({ items: choice, weather: cold }, { ...outfit, bottom: checkedChinos }),
    ).toEqual([])
  })

  test('in formality, unless it keeps the cold out', () => {
    const elegant = { formality: 5 } as const
    const choice = [
      clothes('silk scarf', { ...elegant, type: 'scarf', warmth: 'light' }),
      clothes('dress watch', { ...elegant, type: 'watch' }),
    ]
    const casual = { ...outfit, base: whiteTShirt }

    expect(accessoriesFor({ items: choice, weather: cold })).toEqual(['silk scarf', 'dress watch'])
    expect(accessoriesFor({ items: choice, weather: cold }, casual)).toEqual(['silk scarf'])
  })

  test('the better, the closer it is in formality', () => {
    const choice = [
      clothes('dress watch', { type: 'watch', formality: 5 }),
      clothes('plain watch', { type: 'watch', formality: 4 }),
    ]

    expect(accessoriesFor({ items: choice })).toEqual(['plain watch'])
  })

  test('as an accent, but not as one of many', () => {
    const oliveScarf = clothes('olive scarf', {
      type: 'scarf',
      primaryColor: 'olive',
      warmth: 'medium',
    })
    const choice = [scarf, oliveScarf]
    const colorful = { ...outfit, middle: burgundySweater }

    expect(accessoriesFor({ items: [oliveScarf], weather: cold }, colorful)).toEqual([
      'olive scarf',
    ])
    expect(scarvesOver(manyOutfits(colorful), choice)).toEqual(new Set(['scarf']))
  })
})

/** The same clothes with 60 other pairs of trousers. */
const manyOutfits = (worn: Outfit, primaryColor: Color = 'beige'): Outfit[] =>
  Array.from({ length: 60 }, (_, index) => ({
    ...worn,
    bottom: clothes(`chinos ${index}`, {
      type: 'trousers',
      primaryColor,
      warmth: 'light',
    }),
  }))

const scarvesOver = (outfits: readonly Outfit[], scarves: readonly Item[]) =>
  new Set(
    outfits.flatMap((worn) =>
      accessoriesFor({ items: scarves, weather: { ...cloudy, coldest: 7 } }, worn),
    ),
  )

const scarfIn = (primaryColor: Color, formality = 3) =>
  clothes(`${primaryColor} scarf`, { type: 'scarf', warmth: 'medium', primaryColor, formality })

describe('accessories that are equally good take turns', () => {
  const neutral: Outfit = { ...outfit, base: { ...lightBlueShirt, primaryColor: 'white' } }

  test('another outfit can have another one, and every one gets its turn', () => {
    const scarves = [scarfIn('black'), scarfIn('gray'), scarfIn('navy'), scarfIn('white')]

    expect(scarvesOver(manyOutfits(neutral), scarves)).toEqual(
      new Set(['black scarf', 'gray scarf', 'navy scarf', 'white scarf']),
    )
  })

  test('the same outfit always has the same one, however the wardrobe is sorted', () => {
    const scarves = [scarfIn('black'), scarfIn('gray'), scarfIn('navy'), scarfIn('brown')]
    const timesChanged = manyOutfits(neutral).filter((worn) => {
      const chosen = new Set([
        ...scarvesOver([worn], scarves),
        ...scarvesOver([worn], scarves),
        ...scarvesOver([worn], scarves.toReversed()),
      ])

      return chosen.size !== 1
    })

    expect(timesChanged).toEqual([])
  })

  test('a little less good is still good enough, and much less is not', () => {
    // The accent is ahead of black by exactly 0.1, and of the elegant one by more.
    const scarves = [scarfIn('burgundy'), scarfIn('black'), scarfIn('gray', 5)]

    expect(scarvesOver(manyOutfits(neutral), scarves)).toEqual(
      new Set(['burgundy scarf', 'black scarf']),
    )
  })

  test('but a scarf in a warm color goes before them, when something else has one', () => {
    const scarves = [scarfIn('black'), scarfIn('gray'), scarfIn('beige'), scarfIn('brown')]
    const shoes = clothes('black shoes', {
      type: 'shoes',
      warmth: 'medium',
      waterproofing: 'none',
    })
    const inCoolColors = manyOutfits({ ...neutral, footwear: shoes }, 'gray')

    expect(scarvesOver(manyOutfits(neutral), scarves)).toEqual(
      new Set(['beige scarf', 'brown scarf']),
    )
    expect(scarvesOver(inCoolColors, scarves)).toEqual(
      new Set(['black scarf', 'gray scarf', 'beige scarf', 'brown scarf']),
    )
  })

  test('but the watch follows the belt', () => {
    const watches = manyOutfits(outfit).map((worn) =>
      accessoriesFor({ items: [brownBelt, steelWatch, brownWatch] }, worn).at(-1),
    )

    expect(new Set(watches)).toEqual(new Set(['brown watch']))
  })

  test('unless the outfit has no color yet, and another watch brings one', () => {
    const burgundyWatch = clothes('burgundy watch', { type: 'watch', primaryColor: 'burgundy' })
    const watches = manyOutfits(neutral).map((worn) =>
      accessoriesFor({ items: [brownBelt, steelWatch, brownWatch, burgundyWatch] }, worn).at(-1),
    )

    expect(new Set(watches)).toEqual(new Set(['brown watch', 'burgundy watch']))
  })
})

const beltsFor = (belts: Item[], worn: Outfit) => accessoriesFor({ items: belts }, worn)

describe('the belt', () => {
  const navyBelt = clothes('navy belt', { type: 'belt', primaryColor: 'navy' })
  const blueBelt = clothes('blue belt', { type: 'belt', primaryColor: 'blue' })
  const sneakers = clothes('sneakers', {
    type: 'sneakers',
    primaryColor: 'white',
    warmth: 'light',
    waterproofing: 'none',
  })
  const over = (primaryColor: Color, footwear = sneakers): Outfit => ({
    ...outfit,
    bottom: { ...beigeChinos, primaryColor },
    footwear,
  })

  test.each<{ belt: string; bottoms: Color[] }>([
    { belt: 'navy belt', bottoms: ['blue', 'light-blue', 'navy', 'teal'] },
    {
      belt: 'brown belt',
      bottoms: [
        'brown',
        'beige',
        'taupe',
        'olive',
        'green',
        'light-green',
        'white',
        'burgundy',
        'yellow',
        'pink',
      ],
    },
    { belt: 'black belt', bottoms: ['black', 'gray', 'dark-gray', 'red'] },
  ])('with sneakers, the $belt goes with $bottoms', ({ belt, bottoms }) => {
    const belts = bottoms.map((color) => beltsFor([blackBelt, navyBelt, brownBelt], over(color)))

    expect(new Set(belts.flat())).toEqual(new Set([belt]))
    expect(belts).toHaveLength(bottoms.length)
  })

  test('a blue one goes with blue trousers too', () => {
    expect(beltsFor([blackBelt, blueBelt, brownBelt], over('navy'))).toEqual(['blue belt'])
  })

  test('one that matches goes before one that is closer in formality', () => {
    const elegant = clothes('elegant belt', { type: 'belt', primaryColor: 'brown', formality: 5 })

    expect(beltsFor([blackBelt, elegant], over('beige'))).toEqual(['elegant belt'])
  })

  test('any one is better than none', () => {
    expect(beltsFor([blackBelt], over('beige'))).toEqual(['black belt'])
  })

  test('with boots it has their color, whatever the trousers are', () => {
    expect(beltsFor([navyBelt, brownBelt], over('navy', brownBoots))).toEqual(['brown belt'])
    expect(beltsFor([navyBelt], over('navy', brownBoots))).toEqual([])
  })
})

test('manual choices override the weather', () => {
  const choices = { scarf: 'wear', bag: 'without' } as const

  expect(accessoriesFor({ choices })).toEqual(['scarf', 'brown belt', 'brown watch'])
})

describe('a locked accessory stays', () => {
  test('when the day does not ask for it', () => {
    expect(accessoriesFor({ locked: idsOf(steelWatch, gloves) })).toEqual([
      'gloves',
      'brown belt',
      'steel watch',
      'bag',
    ])
  })

  const dressWatch = clothes('dress watch', { type: 'watch', formality: 5, occasions: ['date'] })

  test.each([
    { locked: dressWatch, because: 'it is too elegant, and for another occasion' },
    { locked: cap, because: 'it does not keep the cold out' },
    { locked: blackBelt, because: 'the boots are brown' },
  ])('$locked.name, although $because', ({ locked }) => {
    const changes = { items: [...items, dressWatch], weather: { ...cloudy, coldest: 1 } }
    const casual = { ...outfit, base: whiteTShirt }

    expect(accessoriesFor(changes, casual)).not.toContain(locked.name)
    expect(accessoriesFor({ ...changes, locked: idsOf(locked) }, casual)).toContain(locked.name)
  })
})

test('a fourth suggestion still remembers the scarf paired with this coat, unless chosen by hand', () => {
  const other = clothes('other scarf', { type: 'scarf', warmth: 'medium' })
  const coat = { ...outfit, outer: blackRaincoat }
  const situation: Situation = {
    items: [scarf, other],
    weather: { ...cloudy, coldest: 4 },
    occasion: 'work',
    choices: {},
    locked: [],
    worn: [],
    seenTops: [],
  }
  const [first] = chooseAccessories(coat, situation, [])
  if (!first) throw new Error('No scarf on a cold day.')
  const gap = { pieces: {}, accessories: [] }
  const earlier = [
    { pieces: { outer: blackRaincoat.id }, accessories: idsOf(first) },
    gap,
    gap,
    gap,
  ]
  const history = { earlier, recentScarves: [null, null, null] }
  expect(chooseAccessories(coat, situation, [], history)).toEqual([first === scarf ? other : scarf])
  expect(chooseAccessories(coat, situation, idsOf(first), history)).toEqual([first])
})

describe('a hat', () => {
  const frostThenSun: Weather = { coldest: 1, warmest: 15, sky: 'sunny' }

  test('is a warm one when the morning is cold and the afternoon warm and sunny', () => {
    expect(accessoriesFor({ items: [cap, woolHat], weather: frostThenSun })).toEqual(['wool hat'])
    expect(accessoriesFor({ items: [cap], weather: frostThenSun })).toEqual(['cap'])
  })

  test.each([
    { hat: cap, weather: { ...cloudy, coldest: 1, warmest: 5 } },
    { hat: woolHat, weather: { ...sunny, coldest: 22, warmest: 26 } },
  ])('of the wrong kind comes only with Wear: $hat.name', ({ hat, weather }) => {
    expect(accessoriesFor({ items: [hat], weather })).toEqual([])
    expect(accessoriesFor({ items: [hat], weather, choices: { hat: 'wear' } })).toEqual([hat.name])
  })

  test('keeps its pattern away from a locked scarf', () => {
    const checkedHat = clothes('checked hat', { type: 'hat', warmth: 'warm', pattern: 'checks' })
    const plainHat = clothes('plain hat', { type: 'hat', warmth: 'warm', formality: 1 })
    const checkedScarf = clothes('checked scarf', {
      type: 'scarf',
      warmth: 'warm',
      pattern: 'checks',
    })
    const situation = {
      items: [checkedHat, plainHat, checkedScarf],
      weather: { coldest: 1, warmest: 4, sky: 'cloudy' } as const,
    }

    expect(accessoriesFor({ ...situation, locked: idsOf(checkedScarf) })).toEqual([
      'plain hat',
      'checked scarf',
    ])
  })
})

/** What comes out with 60 shirts, because each outfit has its own order of equally good accessories. */
const withManyShirts = (changes: Partial<Situation>, rest: Omit<Outfit, 'base'>) =>
  Array.from({ length: 60 }, (_, index) => {
    const base = clothes(`white shirt ${index}`, {
      type: 'shirt',
      primaryColor: 'white',
      warmth: 'medium',
    })

    return accessoriesFor(changes, { base, ...rest })
  }).flat()

describe('the one accent', () => {
  test('is still free over blue jeans', () => {
    const burgundyScarf = clothes('burgundy scarf', {
      type: 'scarf',
      primaryColor: 'burgundy',
      warmth: 'medium',
    })
    const bottom = clothes('blue jeans', {
      type: 'jeans',
      material: 'denim',
      primaryColor: 'blue',
      warmth: 'medium',
    })
    const chilly = { items: [scarf, burgundyScarf], weather: { ...cloudy, coldest: 4 } }

    expect(withManyShirts(chilly, { bottom, footwear: brownBoots })).toContain('burgundy scarf')
  })

  test('is still free with a blue belt', () => {
    const withBlueBelt = [
      clothes('blue belt', { type: 'belt', primaryColor: 'blue' }),
      bag,
      clothes('burgundy bag', { type: 'bag', primaryColor: 'burgundy' }),
    ]
    const bottom = clothes('navy trousers', {
      type: 'trousers',
      primaryColor: 'navy',
      warmth: 'medium',
    })
    const footwear = clothes('white sneakers', {
      type: 'sneakers',
      primaryColor: 'white',
      warmth: 'medium',
      waterproofing: 'none',
    })
    const worn = withManyShirts({ items: withBlueBelt }, { bottom, footwear })

    expect(worn).toContain('blue belt')
    expect(worn).toContain('burgundy bag')
  })
})
