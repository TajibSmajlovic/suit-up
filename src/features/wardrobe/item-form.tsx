import { useRef, useState, type SubmitEvent } from 'react'

import { Picture } from '@/components/picture.tsx'
import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Pictures } from '@/data/items.ts'
import {
  finishItem,
  hasWarmth,
  hasWaterproofing,
  type ItemDraft,
  type RequiredProperty,
} from '@/domain/item-draft.ts'
import { itemTypes } from '@/domain/item-types.ts'
import {
  COLORS,
  imageIdSchema,
  MATERIALS,
  OCCASIONS,
  PATTERNS,
  WARMTHS,
  WATERPROOFINGS,
  type ImageId,
  type Item,
} from '@/domain/item.ts'
import { toggle, type Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { ChoicePills } from './choice-pills.tsx'
import { ColorSwatches } from './color-swatches.tsx'
import { FormalityList } from './formality-list.tsx'
import { ItemPicture } from './item-picture.tsx'
import { LeaveGuard } from './leave-guard.tsx'
import { PictureField } from './picture-field.tsx'
import { PropertyField, TextField } from './property-field.tsx'

/** The properties that are chosen in a sheet. The others are typed in. */
type SheetProperty =
  | Exclude<RequiredProperty, 'name'>
  | 'wardrobeId'
  | 'photoId'
  | 'secondaryColor'
  | 'material'

type ItemFormProps = {
  /** What the form starts with. Later changes of it are ignored. */
  start: ItemDraft
  wardrobes: readonly Wardrobe[]
  isSaving: boolean
  onSave: (item: Item, newPictures: Pictures) => void
}

export function ItemForm({ start, wardrobes, isSaving, onSave }: ItemFormProps) {
  const [draft, setDraft] = useState(start)
  const [hasChanges, setHasChanges] = useState(false)
  const [newPictures, setNewPictures] = useState<Pictures>(new Map())
  const [openSheet, setOpenSheet] = useState<SheetProperty>()
  const nameInput = useRef<HTMLInputElement>(null)

  const result = finishItem(draft)
  const isMissing = 'missing' in result
  const wardrobeNames = Object.fromEntries(wardrobes.map(({ id, name }) => [id, name]))

  function change(properties: Partial<ItemDraft>) {
    setDraft((current) => ({ ...current, ...properties }))
    setHasChanges(true)
  }

  function choose(properties: Partial<ItemDraft>) {
    change(properties)
    setOpenSheet(undefined)
  }

  function addPicture(property: 'drawingId' | 'photoId', picture: Blob) {
    const id = imageIdSchema.parse(crypto.randomUUID())
    setNewPictures((current) => new Map(current).set(id, picture))
    change({ [property]: id })
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()

    if ('item' in result) onSave(result.item, newPictures)
    else if (result.missing === 'name') nameInput.current?.focus()
    else setOpenSheet(result.missing)
  }

  const sheet = <Property extends SheetProperty>(property: Property) => ({
    property,
    isOpen: openSheet === property,
    onOpenChange: (isOpen: boolean) => setOpenSheet(isOpen ? property : undefined),
  })

  return (
    <form onSubmit={submit} className="mt-4">
      <LeaveGuard hasChanges={hasChanges} />

      <div className="flex gap-4 pb-2">
        <PictureField
          title={copy.picture.drawing}
          text={copy.picture.drawingText}
          {...sheet('drawingId')}
          onPick={(picture) => addPicture('drawingId', picture)}
        >
          {draft.drawingId && (
            <DraftPicture id={draft.drawingId} newPictures={newPictures} growsWith={draft.id} />
          )}
        </PictureField>
        <PictureField
          title={copy.picture.photo}
          text={copy.picture.photoText}
          {...sheet('photoId')}
          onPick={(picture) => addPicture('photoId', picture)}
          onRemove={draft.photoId && (() => choose({ photoId: undefined }))}
        >
          {draft.photoId && <DraftPicture id={draft.photoId} newPictures={newPictures} />}
        </PictureField>
      </div>

      <TextField
        ref={nameInput}
        label={copy.properties.name}
        value={draft.name ?? ''}
        placeholder={copy.itemForm.missing.name}
        enterKeyHint="next"
        onChange={(event) => change({ name: event.target.value })}
      />
      {wardrobes.length > 1 && (
        <PropertyField {...sheet('wardrobeId')} value={wardrobeNames[draft.wardrobeId]}>
          <ChoicePills
            options={wardrobes.map(({ id }) => id)}
            names={wardrobeNames}
            chosen={[draft.wardrobeId]}
            onPress={(wardrobeId) => choose({ wardrobeId })}
          />
        </PropertyField>
      )}
      <PropertyField {...sheet('type')} value={draft.type && copy.types[draft.type]}>
        <ChoicePills
          options={itemTypes}
          names={copy.types}
          chosen={asList(draft.type)}
          onPress={(type) => choose({ type })}
        />
      </PropertyField>
      <PropertyField
        {...sheet('primaryColor')}
        value={draft.primaryColor && copy.colors[draft.primaryColor]}
      >
        <ColorSwatches
          colors={COLORS}
          chosen={asList(draft.primaryColor)}
          onPress={(primaryColor) => {
            const { secondaryColor } = draft
            // The second color is always another one.
            choose({
              primaryColor,
              secondaryColor: secondaryColor === primaryColor ? undefined : secondaryColor,
            })
          }}
        />
      </PropertyField>
      <PropertyField {...sheet('pattern')} value={draft.pattern && copy.patterns[draft.pattern]}>
        <ChoicePills
          options={PATTERNS}
          names={copy.patterns}
          chosen={asList(draft.pattern)}
          onPress={(pattern) => choose({ pattern })}
        />
      </PropertyField>
      {draft.type && hasWarmth(draft.type) && (
        <PropertyField {...sheet('warmth')} value={draft.warmth && copy.warmths[draft.warmth]}>
          <ChoicePills
            options={WARMTHS}
            names={copy.warmths}
            chosen={asList(draft.warmth)}
            onPress={(warmth) => choose({ warmth })}
          />
        </PropertyField>
      )}
      {draft.type && hasWaterproofing(draft.type) && (
        <PropertyField
          {...sheet('waterproofing')}
          value={draft.waterproofing && copy.waterproofings[draft.waterproofing]}
        >
          <ChoicePills
            options={WATERPROOFINGS}
            names={copy.waterproofings}
            chosen={asList(draft.waterproofing)}
            onPress={(waterproofing) => choose({ waterproofing })}
          />
        </PropertyField>
      )}
      <PropertyField
        {...sheet('formality')}
        value={draft.formality && `${draft.formality}, ${copy.formalities[draft.formality].name}`}
      >
        <FormalityList chosen={draft.formality} onPress={(formality) => choose({ formality })} />
      </PropertyField>
      <PropertyField
        {...sheet('occasions')}
        value={draft.occasions?.map((occasion) => copy.occasions[occasion]).join(', ')}
      >
        <ChoicePills
          options={OCCASIONS}
          names={copy.occasions}
          chosen={draft.occasions ?? []}
          onPress={(occasion) => {
            const chosen = toggle(draft.occasions, occasion)
            change({ occasions: OCCASIONS.filter((other) => chosen?.includes(other)) })
          }}
        />
        <Button className="mt-6 w-full" onClick={() => setOpenSheet(undefined)}>
          {copy.itemForm.done}
        </Button>
      </PropertyField>

      <h2 className="mt-6 mb-1 text-section">{copy.itemForm.optional}</h2>
      <PropertyField
        {...sheet('secondaryColor')}
        isOptional
        value={draft.secondaryColor && copy.colors[draft.secondaryColor]}
      >
        <ColorSwatches
          colors={COLORS.filter((color) => color !== draft.primaryColor)}
          chosen={asList(draft.secondaryColor)}
          onPress={(secondaryColor) => choose({ secondaryColor })}
        />
        <ClearButton onPress={() => choose({ secondaryColor: undefined })} />
      </PropertyField>
      <PropertyField
        {...sheet('material')}
        isOptional
        value={draft.material && copy.materials[draft.material]}
      >
        <ChoicePills
          options={MATERIALS}
          names={copy.materials}
          chosen={asList(draft.material)}
          onPress={(material) => choose({ material })}
        />
        <ClearButton onPress={() => choose({ material: undefined })} />
      </PropertyField>
      <TextField
        label={copy.properties.brand}
        value={draft.brand ?? ''}
        placeholder={copy.itemForm.none}
        onChange={(event) => change({ brand: event.target.value })}
      />
      <TextField
        type="date"
        label={copy.properties.purchaseDate}
        value={draft.purchaseDate ?? ''}
        onChange={(event) => change({ purchaseDate: event.target.value || undefined })}
      />
      <TextField
        label={copy.properties.notes}
        value={draft.notes ?? ''}
        placeholder={copy.itemForm.none}
        onChange={(event) => change({ notes: event.target.value })}
      />

      <BottomActions>
        <Button type="submit" disabled={isSaving} className="h-14 w-full">
          {isMissing ? copy.itemForm.missing[result.missing] : copy.itemForm.save}
        </Button>
      </BottomActions>
    </form>
  )
}

function ClearButton({ onPress }: { onPress: () => void }) {
  return (
    <Button variant="ghost" className="mt-4 w-full" onClick={onPress}>
      {copy.itemForm.none}
    </Button>
  )
}

type DraftPictureProps = { id: ImageId; newPictures: Pictures; growsWith?: string }

/** A picture that was just chosen is not stored before the item is saved. */
function DraftPicture({ id, newPictures, growsWith }: DraftPictureProps) {
  const newPicture = newPictures.get(id)
  const props = { className: 'max-h-full max-w-full rounded-xl', 'data-grows': growsWith }

  return newPicture ? (
    <Picture blob={newPicture} {...props} />
  ) : (
    <ItemPicture imageId={id} {...props} />
  )
}

const asList = <Value,>(value: Value | undefined): Value[] => (value === undefined ? [] : [value])
