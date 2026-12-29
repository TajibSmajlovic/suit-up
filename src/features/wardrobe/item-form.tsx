import { useRef, useState, type SubmitEvent } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Pictures } from '@/data/items.ts'
import { canHave, finishItem, type ItemDraft, type RequiredProperty } from '@/domain/item-draft.ts'
import {
  BULKS,
  NECKLINES,
  ZIP_STYLES,
  LAYER_ROOMS,
  COLORS,
  imageIdSchema,
  MATERIALS,
  OCCASIONS,
  PATTERNS,
  WARMTHS,
  WATERPROOFINGS,
  type Item,
} from '@/domain/item.ts'
import type { DescribedProperty } from '@/domain/package.ts'
import { toggle, type Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'
import { blazerFit, valueText } from '@/lib/value-text.ts'

import { ChoicePills } from './choice-pills.tsx'
import { ColorSwatches } from './color-swatches.tsx'
import { FormalityList } from './formality-list.tsx'
import { DraftPicture } from './item-picture.tsx'
import { LeaveGuard } from './leave-guard.tsx'
import { PictureField } from './picture-field.tsx'
import { PropertyField, SwitchField, TextField } from './property-field.tsx'
import { TypeChoice } from './type-choice.tsx'

/** The properties that are chosen in a sheet. The others are typed in. */
type SheetProperty =
  | Exclude<RequiredProperty, 'name'>
  | 'wardrobeId'
  | 'photoId'
  | 'secondaryColor'
  | 'material'
  | LayerProperty
  | 'fitsOverBlazer'

type LayerProperty = 'bulk' | 'neckline' | 'zipStyle' | 'layerRoom'
type LayerValue<Key extends LayerProperty> = Exclude<ItemDraft[Key], undefined>

const PICTURE = 'max-h-full max-w-full rounded-xl'

type ItemFormProps = {
  /** What the form starts with. Later changes of it are ignored. */
  start: ItemDraft
  /** The pictures of it that are not stored yet. */
  startPictures?: Pictures
  /** What an AI was not sure of. It is marked until it is changed or the form is saved. */
  unsure?: readonly DescribedProperty[]
  wardrobes: readonly Wardrobe[]
  isSaving: boolean
  saveText?: string
  onSave: (item: Item, newPictures: Pictures) => void
}

export function ItemForm(props: ItemFormProps) {
  const { start, startPictures, unsure = [], wardrobes, isSaving, onSave } = props
  const { saveText = copy.itemForm.save } = props

  const [draft, setDraft] = useState(start)
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set())
  const [newPictures, setNewPictures] = useState<Pictures>(startPictures ?? new Map())
  const [openSheet, setOpenSheet] = useState<SheetProperty>()
  const nameInput = useRef<HTMLInputElement>(null)

  const result = finishItem(draft)
  const isMissing = 'missing' in result
  const wardrobeNames = Object.fromEntries(wardrobes.map(({ id, name }) => [id, name]))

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

  const isUnsure = (property: DescribedProperty) =>
    unsure.includes(property) && !changed.has(property)

  const described = <Property extends SheetProperty & DescribedProperty>(property: Property) => ({
    ...sheet(property),
    value: valueText(property, draft),
    isUnsure: isUnsure(property),
  })

  function layerField<Key extends LayerProperty>(
    property: Key,
    options: readonly LayerValue<Key>[],
    names: Readonly<Record<LayerValue<Key>, string>>,
  ) {
    if (!canHave(draft.type, property)) return null
    const select = (value: LayerValue<Key> | undefined) => choose({ [property]: value })
    return (
      <PropertyField
        {...described(property)}
        value={valueText(property, draft) ?? copy.automaticLayer}
      >
        <ChoicePills
          options={options}
          names={names}
          chosen={options.filter((option) => option === draft[property])}
          onPress={select}
        />
        <ClearButton automatic onPress={() => select(undefined)} />
      </PropertyField>
    )
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <LeaveGuard hasChanges={changed.size > 0} />

      <div className="flex gap-4 pb-2">
        <PictureField
          title={copy.picture.drawing}
          text={copy.picture.drawingText}
          {...sheet('drawingId')}
          onPick={(picture) => addPicture('drawingId', picture)}
        >
          {draft.drawingId && (
            <DraftPicture
              imageId={draft.drawingId}
              newPictures={newPictures}
              data-grows={draft.id}
              className={PICTURE}
            />
          )}
        </PictureField>
        <PictureField
          title={copy.picture.photo}
          {...sheet('photoId')}
          onPick={(picture) => addPicture('photoId', picture)}
          onRemove={draft.photoId && (() => choose({ photoId: undefined }))}
        >
          {draft.photoId && (
            <DraftPicture imageId={draft.photoId} newPictures={newPictures} className={PICTURE} />
          )}
        </PictureField>
      </div>

      <TextField
        ref={nameInput}
        label={copy.properties.name}
        isUnsure={isUnsure('name')}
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
      <PropertyField {...described('type')}>
        <TypeChoice chosen={draft.type} onPress={(type) => choose({ type })} />
      </PropertyField>
      <PropertyField {...described('primaryColor')}>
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
      <PropertyField {...described('pattern')}>
        <ChoicePills
          options={PATTERNS}
          names={copy.patterns}
          chosen={asList(draft.pattern)}
          onPress={(pattern) => choose({ pattern })}
        />
      </PropertyField>
      {canHave(draft.type, 'hasGraphic') && (
        <SwitchField
          label={copy.properties.hasGraphic}
          isOn={draft.hasGraphic === true}
          isUnsure={isUnsure('hasGraphic')}
          onChange={(hasGraphic) => change({ hasGraphic })}
        />
      )}
      {canHave(draft.type, 'warmth') && (
        <PropertyField {...described('warmth')}>
          <ChoicePills
            options={WARMTHS}
            names={copy.warmths}
            chosen={asList(draft.warmth)}
            onPress={(warmth) => choose({ warmth })}
          />
        </PropertyField>
      )}
      {canHave(draft.type, 'waterproofing') && (
        <PropertyField {...described('waterproofing')}>
          <ChoicePills
            options={WATERPROOFINGS}
            names={copy.waterproofings}
            chosen={asList(draft.waterproofing)}
            onPress={(waterproofing) => choose({ waterproofing })}
          />
        </PropertyField>
      )}
      {canHave(draft.type, 'fitsOverBlazer') && (
        <PropertyField
          {...described('fitsOverBlazer')}
          value={copy.blazerFit[blazerFit(draft.fitsOverBlazer)]}
        >
          <ChoicePills
            options={['yes', 'no', 'unknown'] as const}
            names={copy.blazerFit}
            chosen={[blazerFit(draft.fitsOverBlazer)]}
            onPress={(answer) =>
              choose({ fitsOverBlazer: answer === 'unknown' ? undefined : answer === 'yes' })
            }
          />
        </PropertyField>
      )}
      <PropertyField {...described('formality')}>
        <FormalityList chosen={draft.formality} onPress={(formality) => choose({ formality })} />
      </PropertyField>
      <PropertyField {...described('occasions')}>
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
      {layerField('bulk', BULKS, copy.bulk)}
      {layerField('neckline', NECKLINES, copy.neckline)}
      {layerField('zipStyle', ZIP_STYLES, copy.zipStyle)}
      {layerField('layerRoom', LAYER_ROOMS, copy.layerRoom)}
      <PropertyField {...described('secondaryColor')} isOptional>
        <ColorSwatches
          colors={COLORS.filter((color) => color !== draft.primaryColor)}
          chosen={asList(draft.secondaryColor)}
          onPress={(secondaryColor) => choose({ secondaryColor })}
        />
        <ClearButton onPress={() => choose({ secondaryColor: undefined })} />
      </PropertyField>
      <PropertyField {...described('material')} isOptional>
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
        isUnsure={isUnsure('brand')}
        value={draft.brand ?? ''}
        placeholder={copy.itemForm.none}
        onChange={(event) => change({ brand: event.target.value })}
      />
      <TextField
        type="date"
        label={copy.properties.purchaseDate}
        isUnsure={isUnsure('purchaseDate')}
        value={draft.purchaseDate ?? ''}
        onChange={(event) => change({ purchaseDate: event.target.value || undefined })}
      />
      <TextField
        label={copy.properties.notes}
        isUnsure={isUnsure('notes')}
        value={draft.notes ?? ''}
        placeholder={copy.itemForm.none}
        onChange={(event) => change({ notes: event.target.value })}
      />

      <BottomActions>
        <Button type="submit" disabled={isSaving} className="w-full">
          {isMissing ? copy.itemForm.missing[result.missing] : saveText}
        </Button>
      </BottomActions>
    </form>
  )
}

function ClearButton({ onPress, automatic }: { onPress: () => void; automatic?: boolean }) {
  return (
    <Button variant="ghost" className="mt-4 w-full" onClick={onPress}>
      {automatic ? copy.automaticLayer : copy.itemForm.none}
    </Button>
  )
}

const asList = <Value,>(value: Value | undefined): Value[] => (value === undefined ? [] : [value])
