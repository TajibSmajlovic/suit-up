/** What an outfit is made of. Base, bottom and footwear are always there. */
export const MAIN_SLOTS = ['outer', 'middle', 'base', 'bottom', 'footwear'] as const

/** What goes with an outfit when there is a reason for it. */
export const ACCESSORY_SLOTS = [
  'hat',
  'scarf',
  'gloves',
  'belt',
  'glasses',
  'watch',
  'bag',
  'umbrella',
] as const

export type MainSlot = (typeof MAIN_SLOTS)[number]
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number]
/** Where an item sits in an outfit. An outfit holds at most one item per slot. */
export type Slot = MainSlot | AccessorySlot

export const isAccessorySlot = (slot: Slot): slot is AccessorySlot =>
  ACCESSORY_SLOTS.some((accessory) => accessory === slot)

export const SECTIONS = ['hats', 'outerwear', 'tops', 'bottoms', 'footwear', 'accessories'] as const

/** The heading an item is listed under in the wardrobe. */
export type Section = (typeof SECTIONS)[number]

/** The weather properties an item of this type must have. */
type WeatherProperties = 'none' | 'warmth' | 'warmth-and-waterproofing'

type ItemTypeTraits = Readonly<{ slot: Slot; section: Section; weather: WeatherProperties }>

/** What each type is. After a new row here, the compiler names the other tables that need one too. */
export const ITEM_TYPES = {
  't-shirt': { slot: 'base', section: 'tops', weather: 'warmth' },
  'long-sleeve': { slot: 'base', section: 'tops', weather: 'warmth' },
  polo: { slot: 'base', section: 'tops', weather: 'warmth' },
  shirt: { slot: 'base', section: 'tops', weather: 'warmth' },
  turtleneck: { slot: 'base', section: 'tops', weather: 'warmth' },
  sweater: { slot: 'middle', section: 'tops', weather: 'warmth' },
  'half-zip': { slot: 'middle', section: 'tops', weather: 'warmth' },
  sweatshirt: { slot: 'middle', section: 'tops', weather: 'warmth' },
  'zip-sweatshirt': { slot: 'middle', section: 'tops', weather: 'warmth' },
  blazer: { slot: 'middle', section: 'tops', weather: 'warmth' },
  vest: { slot: 'outer', section: 'outerwear', weather: 'warmth-and-waterproofing' },
  jacket: { slot: 'outer', section: 'outerwear', weather: 'warmth-and-waterproofing' },
  coat: { slot: 'outer', section: 'outerwear', weather: 'warmth-and-waterproofing' },
  trousers: { slot: 'bottom', section: 'bottoms', weather: 'warmth' },
  jeans: { slot: 'bottom', section: 'bottoms', weather: 'warmth' },
  shorts: { slot: 'bottom', section: 'bottoms', weather: 'warmth' },
  sneakers: { slot: 'footwear', section: 'footwear', weather: 'warmth-and-waterproofing' },
  shoes: { slot: 'footwear', section: 'footwear', weather: 'warmth-and-waterproofing' },
  boots: { slot: 'footwear', section: 'footwear', weather: 'warmth-and-waterproofing' },
  hat: { slot: 'hat', section: 'hats', weather: 'warmth' },
  scarf: { slot: 'scarf', section: 'accessories', weather: 'warmth' },
  gloves: { slot: 'gloves', section: 'accessories', weather: 'warmth' },
  belt: { slot: 'belt', section: 'accessories', weather: 'none' },
  glasses: { slot: 'glasses', section: 'accessories', weather: 'none' },
  watch: { slot: 'watch', section: 'accessories', weather: 'none' },
  bag: { slot: 'bag', section: 'accessories', weather: 'none' },
  umbrella: { slot: 'umbrella', section: 'accessories', weather: 'none' },
} as const satisfies Record<string, ItemTypeTraits>

export type ItemType = keyof typeof ITEM_TYPES

/** The types that an outfit is made of, without the accessories. */
export type MainType = {
  [Type in ItemType]: (typeof ITEM_TYPES)[Type]['slot'] extends MainSlot ? Type : never
}[ItemType]

export const isMainType = (type: ItemType): type is MainType =>
  !isAccessorySlot(ITEM_TYPES[type].slot)

type TypeWithWeather<W extends WeatherProperties> = {
  [Type in ItemType]: (typeof ITEM_TYPES)[Type]['weather'] extends W ? Type : never
}[ItemType]

const isItemType = (name: string): name is ItemType => Object.hasOwn(ITEM_TYPES, name)

export const itemTypes: readonly ItemType[] = Object.keys(ITEM_TYPES).filter(isItemType)

export function typesWithWeather<W extends WeatherProperties>(weather: W): TypeWithWeather<W>[] {
  return itemTypes.filter(
    (type): type is TypeWithWeather<W> => ITEM_TYPES[type].weather === weather,
  )
}
