import { useState } from 'react'

import type { Pictures } from '@/data/items.ts'
import type { ItemDraft, RequiredProperty } from '@/domain/item-draft.ts'
import { imageIdSchema } from '@/domain/item.ts'
import type { DescribedProperty } from '@/domain/package.ts'
import { valueText } from '@/lib/value-text.ts'

export type LayerProperty =
  | 'bulk'
  | 'neckline'
  | 'zipStyle'
  | 'layerRoom'
  | 'lightness'
  | 'colorStrength'
  | 'colorRole'
  | 'blazerStyle'
  | 'wash'
  | 'hood'

/** The properties that are chosen in a sheet. The others are typed in. */
type SheetProperty =
  | Exclude<RequiredProperty, 'name'>
  | 'wardrobeId'
  | 'photoId'
  | 'secondaryColor'
  | 'material'
  | LayerProperty
  | 'fitsOverBlazer'

type Start = {
  start: ItemDraft
  startPictures: Pictures | undefined
  unsure: readonly DescribedProperty[]
}

export type ItemFormState = ReturnType<typeof useItemForm>

/** The item as it is filled in, and which sheet is open. */
export function useItemForm({ start, startPictures, unsure }: Start) {
  const [draft, setDraft] = useState(start)
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set())
  const [newPictures, setNewPictures] = useState<Pictures>(startPictures ?? new Map())
  const [openSheet, setOpenSheet] = useState<SheetProperty>()

  function change(properties: Partial<ItemDraft>) {
    setDraft((current) => ({ ...current, ...properties }))
    setChanged((current) => new Set([...current, ...Object.keys(properties)]))
  }

  function choose(properties: Partial<ItemDraft>) {
    change(properties)
    setOpenSheet(undefined)
  }

  function addPicture(property: 'drawingId' | 'photoId', picture: Blob) {
    const id = imageIdSchema.parse(crypto.randomUUID())
    setNewPictures((current) => new Map(current).set(id, picture))
    // The figure wears only the drawing that its place was made for.
    change(property === 'drawingId' ? { drawingId: id, figure: undefined } : { photoId: id })
  }

  const sheet = <Property extends SheetProperty>(property: Property) => ({
    property,
    isOpen: openSheet === property,
    onOpenChange: (isOpen: boolean) => setOpenSheet(isOpen ? property : undefined),
  })

  const isUnsure = (property: DescribedProperty) =>
    unsure.includes(property) && !changed.has(property)

  const described = <Property extends SheetProperty & DescribedProperty>(property: Property) => ({
    ...sheet(property),
    value: valueText(property, draft),
    isUnsure: isUnsure(property),
  })

  return {
    draft,
    newPictures,
    hasChanges: changed.size > 0,
    change,
    /** Changes the item and closes the sheet. */
    choose,
    addPicture,
    setOpenSheet,
    sheet,
    isUnsure,
    described,
  }
}
