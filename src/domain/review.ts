import { canHave, finishItem, type ItemDraft, type RequiredProperty } from './item-draft.ts'
import type { Item, ItemId, WardrobeId } from './item.ts'
import { DESCRIBED_PROPERTIES, type DescribedProperty } from './package.ts'
import type { Wardrobe } from './wardrobe.ts'

/** An item from a package, before it is in a wardrobe. */
export type ImportedItem = Readonly<{
  /** Of an item that the owner has, it can hold only what is going to change. See `draftToSave`. */
  draft: ItemDraft
  /** What the AI was not sure of. Empty as soon as the owner has looked at it. */
  unsure: readonly DescribedProperty[]
}>

export type ReviewedItem = ImportedItem &
  Readonly<{
    /** Another item that this one may be, until the owner answers. */
    alike?: ItemId
    /** The item with the same id, as it was when the owner chose the changes over it. */
    accepted?: Item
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

const COMPARED_PROPERTIES = ['drawingId', 'figure', 'photoId', ...DESCRIBED_PROPERTIES] as const

type ComparedProperty = (typeof COMPARED_PROPERTIES)[number]

/** Items that need the owner come first. They keep their places afterwards, so nothing jumps on the screen. */
export function startReview(
  wardrobeId: WardrobeId,
  imported: readonly ImportedItem[],
  owned: readonly Item[],
): Review {
  const items = imported.flatMap((item): ReviewedItem[] => {
    const current = findById(item.draft.id, owned)
    if (current) return findDifferences(current, item.draft).length > 0 ? [item] : []
    const alike = owned.find((other) => isAlike(other, item.draft))

    return [alike ? { ...item, alike: alike.id } : item]
  })
  const isClear = (item: ReviewedItem) => {
    const step = nextStep(item, owned)

    return step.kind === 'ready' && step.unsure.length === 0
  }

  return {
    wardrobeId,
    items: items.toSorted((one, other) => Number(isClear(one)) - Number(isClear(other))),
    skipped: imported.length - items.length,
  }
}

/** What the owner has can change while the review waits, so every step starts from the items as they are now. */
export function nextStep(item: ReviewedItem, owned: readonly Item[]): ReviewStep {
  const { draft, unsure, accepted } = item

  const current = findById(draft.id, owned)
  if (current) {
    const differences = findDifferences(current, draft)
    const isAnswered = differences.every(
      (property) => accepted && isSame(property, accepted, current),
    )
    if (!isAnswered) return { kind: 'changed', current, differences }
  }

  const alike = item.alike && findById(item.alike, owned)
  if (alike) return { kind: 'alike', current: alike, differences: findDifferences(alike, draft) }

  const whole = draftToSave(item, owned)
  const result = finishItem(whole)
  if ('missing' in result) return { kind: 'incomplete', missing: result.missing }

  return { kind: 'ready', item: result.item, unsure: openQuestions({ draft: whole, unsure }) }
}

/** All of the item as it would be saved now. One that the owner has stays where it is, and in its status. */
export function draftToSave({ draft, accepted }: ReviewedItem, owned: readonly Item[]): ItemDraft {
  const current = findById(draft.id, owned)
  if (current) {
    const { wardrobeId, status } = current

    return { ...current, ...draft, wardrobeId, status }
  }

  if (!accepted) return draft

  // The owner deleted it meanwhile, and its pictures are gone with it.
  const { drawingId: _drawingId, figure: _figure, photoId: _photoId, ...described } = accepted

  return { ...described, ...draft }
}

/** What the owner should look at. A property that the type does not have is no question. */
export function openQuestions({ draft, unsure }: ImportedItem): DescribedProperty[] {
  return unsure.filter((property) => canHave(draft.type, property))
}

/** Takes the item as the package has it. What the package says nothing about stays as it is. */
export function acceptItem({ draft, unsure }: ReviewedItem, current: Item): ReviewedItem {
  if (current.id !== draft.id) return { draft, unsure }

  return { ...changesTo(current, { ...current, ...draft }), unsure }
}

/** Takes every item that is different in the package. Those that may be another item still ask. */
export function acceptChanges<AnyReview extends Review>(
  review: AnyReview,
  owned: readonly Item[],
): AnyReview {
  return {
    ...review,
    items: review.items.map((item) => {
      const step = nextStep(item, owned)

      return step.kind === 'changed' ? acceptItem(item, step.current) : item
    }),
  }
}

/** Takes the item as the owner has corrected it, with nothing left to ask. */
export function correctItem(corrected: Item, current: Item | undefined): ReviewedItem {
  return { ...(current ? changesTo(current, corrected) : { draft: corrected }), unsure: [] }
}

/** Keeps only what becomes different, so that whatever else the owner changes until it is saved stays. */
function changesTo(accepted: Item, draft: ItemDraft): Pick<ReviewedItem, 'draft' | 'accepted'> {
  const { id, wardrobeId, status } = draft
  const changes: ItemDraft = { id, wardrobeId, status }
  for (const property of COMPARED_PROPERTIES) {
    if (!isSame(property, accepted, draft)) copyProperty(property, draft, changes)
  }

  return { draft: changes, accepted }
}

/** Also when it is empty: then the change is that it goes away. */
function copyProperty<Property extends ComparedProperty>(
  property: Property,
  from: Readonly<Pick<ItemDraft, Property>>,
  to: Pick<ItemDraft, Property>,
): void {
  to[property] = from[property]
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
  return COMPARED_PROPERTIES.filter((property) => {
    if (draft[property] === undefined || !canHave(draft.type ?? current.type, property))
      return false

    return !isSame(property, current, draft)
  })
}

function isSame(
  property: ComparedProperty,
  { [property]: one }: ItemDraft,
  { [property]: other }: ItemDraft,
) {
  // An item without a graphic stores nothing, and a package can say `false`.
  if (property === 'hasGraphic') return Boolean(one) === Boolean(other)
  if (property === 'figure') return JSON.stringify(one) === JSON.stringify(other)
  if (Array.isArray(one) && Array.isArray(other)) {
    return one.length === other.length && one.every((value) => other.includes(value))
  }

  return one === other
}

const findById = (itemId: ItemId, items: readonly Item[]): Item | undefined =>
  items.find(({ id }) => id === itemId)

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
