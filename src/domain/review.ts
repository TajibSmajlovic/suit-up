import { canHave, finishItem, type ItemDraft, type RequiredProperty } from './item-draft.ts'
import type { Item, ItemId, ItemProperties, WardrobeId } from './item.ts'
import { DESCRIBED_PROPERTIES, type DescribedProperty } from './package.ts'
import type { Wardrobe } from './wardrobe.ts'

/** An item from a package, before it is in a wardrobe. */
export type ImportedItem = Readonly<{
  draft: ItemDraft
  /** What the AI was not sure of. Empty as soon as the owner has looked at it. */
  unsure: readonly DescribedProperty[]
}>

export type ReviewedItem = ImportedItem &
  Readonly<{
    /** The item this may already be, until the owner answers. With the same id it is surely that one. */
    match?: ItemId
  }>

export type Review = Readonly<{
  /** Where the new items go. One of them can still go somewhere else. */
  wardrobeId: WardrobeId
  items: readonly ReviewedItem[]
  /** How many items of the package are already in the app, just as they are in it. */
  skipped: number
}>

/** What the owner can do with an item in a review. */
export type ReviewStep =
  | { kind: 'ready'; item: Item; unsure: readonly DescribedProperty[] }
  | { kind: 'incomplete'; missing: RequiredProperty }
  | { kind: 'changed'; current: Item; differences: readonly ComparedProperty[] }
  | { kind: 'alike'; current: Item; differences: readonly ComparedProperty[] }

const COMPARED_PROPERTIES = ['drawingId', 'photoId', ...DESCRIBED_PROPERTIES] as const

type ComparedProperty = (typeof COMPARED_PROPERTIES)[number]

/** Items that need the owner come first. They keep their places afterwards, so nothing jumps on the screen. */
export function startReview(
  wardrobeId: WardrobeId,
  imported: readonly ImportedItem[],
  owned: readonly Item[],
): Review {
  const items = imported.flatMap((item) => {
    const match = findMatch(item.draft, owned)
    if (match?.id === item.draft.id && findDifferences(match, item.draft).length === 0) return []

    return [match ? { ...item, match: match.id } : item]
  })

  return {
    wardrobeId,
    items: items.toSorted((one, other) => Number(isClear(one)) - Number(isClear(other))),
    skipped: imported.length - items.length,
  }
}

function isClear(item: ImportedItem): boolean {
  const step = nextStep(item, [])

  return step.kind === 'ready' && step.unsure.length === 0
}

export function nextStep(
  { draft, unsure, match }: ReviewedItem,
  owned: readonly Item[],
): ReviewStep {
  const current = match && owned.find(({ id }) => id === match)
  if (current) {
    const differences = findDifferences(current, draft)

    return { kind: current.id === draft.id ? 'changed' : 'alike', current, differences }
  }

  const result = finishItem(draft)
  if ('missing' in result) return { kind: 'incomplete', missing: result.missing }

  return { kind: 'ready', item: result.item, unsure: openQuestions({ draft, unsure }) }
}

/** What the owner should look at. A property that the type does not have is no question. */
export function openQuestions({ draft, unsure }: ImportedItem): DescribedProperty[] {
  return unsure.filter((property) => canHave(draft.type, property))
}

/** Takes the item as the package has it. What the package says nothing about stays as it is. */
export function acceptItem(
  { draft, unsure }: ReviewedItem,
  current: Item | undefined,
): ReviewedItem {
  if (current?.id !== draft.id) return { draft, unsure }

  const { wardrobeId, status } = current

  return { draft: { ...current, ...draft, wardrobeId, status }, unsure }
}

/**
 * Sends the new items to another wardrobe. An item that was already sent somewhere else on its own goes
 * there, and one that the owner owns stays where it is.
 */
export function sendTo<AnyReview extends Review>(
  wardrobeId: WardrobeId,
  review: AnyReview,
  owned: readonly Item[],
): AnyReview {
  const moves = ({ draft }: ReviewedItem) =>
    draft.wardrobeId === review.wardrobeId && !owned.some(({ id }) => id === draft.id)

  return {
    ...review,
    wardrobeId,
    items: review.items.map((item) =>
      moves(item) ? { ...item, draft: { ...item.draft, wardrobeId } } : item,
    ),
  }
}

/** What was on its way to a wardrobe that is not there any more goes to this one. */
export function replaceLostWardrobes<AnyReview extends Review>(
  review: AnyReview,
  wardrobes: readonly Wardrobe[],
  instead: WardrobeId,
): AnyReview {
  const existing = (id: WardrobeId) =>
    wardrobes.some((wardrobe) => wardrobe.id === id) ? id : instead

  return {
    ...review,
    wardrobeId: existing(review.wardrobeId),
    items: review.items.map((item) => ({
      ...item,
      draft: { ...item.draft, wardrobeId: existing(item.draft.wardrobeId) },
    })),
  }
}

/** Changes one item of the review, or takes it off the list. */
export function updateItem<AnyReview extends Review>(
  review: AnyReview,
  id: ItemId,
  update: (item: ReviewedItem) => ReviewedItem | undefined,
): AnyReview {
  return {
    ...review,
    items: review.items.flatMap((item) => (item.draft.id === id ? (update(item) ?? []) : [item])),
  }
}

/** Brings one item back to where and how it was. What happened to the others since then stays. */
export function undoItem<AnyReview extends Review>(
  review: AnyReview,
  id: ItemId,
  before: Review,
): AnyReview {
  const items = before.items.flatMap((item) =>
    item.draft.id === id ? [item] : review.items.filter(({ draft }) => draft.id === item.draft.id),
  )

  return { ...review, items }
}

/** What the package says otherwise. A property that it does not have is not a difference. */
function findDifferences(current: Item, draft: ItemDraft): ComparedProperty[] {
  const properties: Partial<ItemProperties> = current

  return COMPARED_PROPERTIES.filter((property) => {
    if (draft[property] === undefined || !canHave(draft.type ?? current.type, property))
      return false

    return !isSame(properties[property], draft[property])
  })
}

function isSame(one: unknown, other: unknown): boolean {
  if (Array.isArray(one) && Array.isArray(other)) {
    return one.length === other.length && one.every((value) => other.includes(value))
  }

  return one === other
}

function findMatch(draft: ItemDraft, owned: readonly Item[]): Item | undefined {
  return owned.find(({ id }) => id === draft.id) ?? owned.find((item) => isAlike(item, draft))
}

/** More than half of the words in the shorter name. One shared word is often only the type. */
const SHARED_WORDS = 0.5

function isAlike(item: Item, { type, primaryColor, name }: ItemDraft): boolean {
  if (item.type !== type || item.primaryColor !== primaryColor || !name) return false

  const [shorter = [], longer = []] = [wordsOf(item.name), wordsOf(name)].toSorted(
    (one, other) => one.length - other.length,
  )
  const shared = shorter.filter((word) => longer.includes(word))

  return shared.length > shorter.length * SHARED_WORDS
}

/** `Košulja` and `kosulja` are the same word. */
function wordsOf(name: string): string[] {
  const plain = name.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

  return plain.match(/[\p{L}\p{N}]+/gu) ?? []
}
