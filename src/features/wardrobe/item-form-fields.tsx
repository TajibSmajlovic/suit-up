import { Button } from '@/components/ui/button.tsx'
import type { ItemDraft } from '@/domain/item-draft.ts'
import { canHave, COLORS, OCCASIONS } from '@/domain/item.ts'
import { toggle, type Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'
import { blazerFit } from '@/lib/value-text.ts'

import { ChoicePills } from './choice-pills.tsx'
import { ColorSwatches } from './color-swatches.tsx'
import { DraftPicture } from './item-picture.tsx'
import { PictureField } from './picture-field.tsx'
import { PropertyField } from './property-field.tsx'
import type { ItemFormState, LayerProperty } from './use-item-form.ts'

const PICTURE = 'max-h-full max-w-full rounded-xl'

type FieldProps = { form: ItemFormState }

export function PictureFields({ form }: FieldProps) {
  const { draft, newPictures, addPicture, choose, sheet } = form

  return (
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
  )
}

export function WardrobeField({
  form,
  wardrobes,
}: FieldProps & { wardrobes: readonly Wardrobe[] }) {
  const { draft, choose, sheet } = form
  const wardrobeNames = Object.fromEntries(wardrobes.map(({ id, name }) => [id, name]))
  if (wardrobes.length < 2) return null

  return (
    <PropertyField {...sheet('wardrobeId')} value={wardrobeNames[draft.wardrobeId]}>
      <ChoicePills
        options={wardrobes.map(({ id }) => id)}
        names={wardrobeNames}
        chosen={[draft.wardrobeId]}
        onPress={(wardrobeId) => choose({ wardrobeId })}
      />
    </PropertyField>
  )
}

type ChoiceProperty = 'pattern' | 'warmth' | 'waterproofing' | 'material' | LayerProperty
type ChoiceValue<Property extends ChoiceProperty> = Exclude<ItemDraft[Property], undefined>

type ChoiceFieldProps<Property extends ChoiceProperty> = FieldProps & {
  property: Property
  options: readonly ChoiceValue<Property>[]
  names: Readonly<Record<ChoiceValue<Property>, string>>
  /** What it means to choose none of them. Leave it out when the item needs one. */
  without?: 'none' | 'automatic'
}

/** One of a few values, for the types of clothes that have this property. */
export function ChoiceField<Property extends ChoiceProperty>(props: ChoiceFieldProps<Property>) {
  const { form, property, options, names, without } = props
  const { draft, choose, described } = form
  if (!canHave(draft.type, property)) return null

  const isAutomatic = without === 'automatic'
  const field = described(property)
  const select = (value: ChoiceValue<Property> | undefined) => choose({ [property]: value })

  return (
    <PropertyField
      {...field}
      value={field.value ?? (isAutomatic ? copy.automaticLayer : undefined)}
      isOptional={without !== undefined}
    >
      <ChoicePills
        options={options}
        names={names}
        chosen={options.filter((option) => option === draft[property])}
        onPress={select}
      />
      {without && <ClearButton automatic={isAutomatic} onPress={() => select(undefined)} />}
    </PropertyField>
  )
}

export function PrimaryColorField({ form }: FieldProps) {
  const { draft, choose, described } = form

  return (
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
  )
}

export function SecondaryColorField({ form }: FieldProps) {
  const { draft, choose, described } = form

  return (
    <PropertyField {...described('secondaryColor')} isOptional>
      <ColorSwatches
        colors={COLORS.filter((color) => color !== draft.primaryColor)}
        chosen={asList(draft.secondaryColor)}
        onPress={(secondaryColor) => choose({ secondaryColor })}
      />
      <ClearButton onPress={() => choose({ secondaryColor: undefined })} />
    </PropertyField>
  )
}

export function BlazerField({ form }: FieldProps) {
  const { draft, choose, described } = form
  if (!canHave(draft.type, 'fitsOverBlazer')) return null

  return (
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
  )
}

export function OccasionsField({ form }: FieldProps) {
  const { draft, change, setOpenSheet, described } = form

  return (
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
