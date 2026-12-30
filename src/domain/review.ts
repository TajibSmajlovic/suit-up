import { finishItem, type ItemDraft, type RequiredProperty } from './item-draft.ts'
import { canHave, type Item, type ItemId, type WardrobeId } from './item.ts'
import { DESCRIBED_PROPERTIES, type DescribedProperty } from './package.ts'
import type { Wardrobe } from './wardrobe.ts'

/** An item from a package, before it is in a wardrobe. */
export type ImportedItem = Readonly<{
  /** For an existing item, only changed fields are needed. See `draftToSave`. */
  draft: ItemDraft
  /** Unconfirmed fields from the package. */
  unsure: readonly DescribedProperty[]
}>

export type ReviewedItem = ImportedItem &
  Readonly<{
    /** Possible duplicate, until the comparison is resolved. */
    alike?: ItemId
    /** Snapshot of the item when the changes were accepted. */
    accepted?: Item
  }>

export type Review = Readonly<{
  /** Where the new items go. One of them can still go somewhere else. */
  wardrobeId: WardrobeId
  items: readonly ReviewedItem[]
  /** How many items of the package are already in the app, just as they are in it. */
  skipped: number
}>

export type ReviewStep =
  | { kind: 'ready'; item: Item; unsure: readonly DescribedProperty[] }
  | { kind: 'incomplete'; missing: RequiredProperty }
  | { kind: 'changed'; current: Item; differences: readonly ComparedProperty[] }
  | { kind: 'alike'; current: Item; differences: readonly ComparedProperty[] }

const COMPARED_PROPERTIES = ['drawingId', 'figure', 'photoId', ...DESCRIBED_PROPERTIES] as const

type ComparedProperty = (typeof COMPARED_PROPERTIES)[number]

/** Put items needing attention first. Keep that order as questions are answered. */
export function startReview(
  wardrobeId: WardrobeId,
  imported: readonly ImportedItem[],
  owned: readonly Item[],
): Review {
  const byId = new Map(owned.map((item) => [item.id, item]))
  const attention: ReviewedItem[] = []
  const ready: ReviewedItem[] = []

  for (const item of imported) {
    const current = byId.get(item.draft.id)
    if (current) {
      if (findDifferences(current, item.draft).length > 0) attention.push(item)
      continue
    }

    const alike = owned.find((other) => isAlike(other, item.draft))
    if (alike) {
      attention.push({ ...item, alike: alike.id })
      continue
    }

    const step = checkDraft(item)
    if (step.kind === 'ready' && step.unsure.length === 0) ready.push(item)
    else attention.push(item)
  }

  return {
    wardrobeId,
    items: [...attention, ...ready],
    skipped: imported.length - attention.length - ready.length,
  }
}

/** The wardrobe can change while a review is open. Compare against the latest saved item. */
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

  return checkDraft({ draft: draftToSave(item, owned), unsure })
}

function checkDraft(item: ImportedItem): ReviewStep {
  const result = finishItem(item.draft)
  if ('missing' in result) return { kind: 'incomplete', missing: result.missing }

  return { kind: 'ready', item: result.item, unsure: openQuestions(item) }
}

/** An update keeps the current wardrobe and status. */
export function draftToSave({ draft, accepted }: ReviewedItem, owned: readonly Item[]): ItemDraft {
  const current = findById(draft.id, owned)
  if (current) {
    const { wardrobeId, status } = current

    return { ...current, ...draft, wardrobeId, status }
  }

  if (!accepted) return draft

  // Deleting an item also deletes its pictures.
  const { drawingId: _drawingId, figure: _figure, photoId: _photoId, ...described } = accepted

  return { ...described, ...draft }
}

/** Ignore questions about properties that do not apply to this type. */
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

export function correctItem(corrected: Item, current: Item | undefined): ReviewedItem {
  return { ...(current ? changesTo(current, corrected) : { draft: corrected }), unsure: [] }
}

/** Keep only changes so unrelated wardrobe edits survive the review. */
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

/** Changing the destination leaves existing items and individual wardrobe choices alone. */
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

/** An omitted key leaves the saved value alone. An explicit undefined clears it. */
function findDifferences(current: Item, draft: ItemDraft): ComparedProperty[] {
  return COMPARED_PROPERTIES.filter((property) => {
    if (!Object.hasOwn(draft, property) || !canHave(draft.type ?? current.type, property))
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
