import { useRef, type SubmitEvent } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Pictures } from '@/data/items.ts'
import { finishItem, type ItemDraft } from '@/domain/item-draft.ts'
import {
  BULKS,
  LIGHTNESS,
  COLOR_STRENGTHS,
  COLOR_ROLES,
  BLAZER_STYLES,
  WASHES,
  HOODS,
  canHave,
  NECKLINES,
  ZIP_STYLES,
  LAYER_ROOMS,
  MATERIALS,
  PATTERNS,
  WARMTHS,
  WATERPROOFINGS,
  type Item,
} from '@/domain/item.ts'
import type { DescribedProperty } from '@/domain/package.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { FormalityList } from './formality-list.tsx'
import {
  BlazerField,
  ChoiceField,
  OccasionsField,
  PictureFields,
  PrimaryColorField,
  SecondaryColorField,
  WardrobeField,
} from './item-form-fields.tsx'
import { LeaveGuard } from './leave-guard.tsx'
import { PropertyField, SwitchField, TextField } from './property-field.tsx'
import { TypeChoice } from './type-choice.tsx'
import { useItemForm, type ItemFormState } from './use-item-form.ts'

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

  const form = useItemForm({ start, startPictures, unsure })
  const { draft, newPictures, change, choose, setOpenSheet, isUnsure, described } = form
  const nameInput = useRef<HTMLInputElement>(null)

  const result = finishItem(draft)

  function submit(event: SubmitEvent) {
    event.preventDefault()

    if ('item' in result) onSave(result.item, newPictures)
    else if (result.missing === 'name') nameInput.current?.focus()
    else setOpenSheet(result.missing)
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <LeaveGuard hasChanges={form.hasChanges} />

      <PictureFields form={form} />
      <TextField
        ref={nameInput}
        label={copy.properties.name}
        isUnsure={isUnsure('name')}
        value={draft.name ?? ''}
        placeholder={copy.itemForm.missing.name}
        enterKeyHint="next"
        onChange={(event) => change({ name: event.target.value })}
      />
      <WardrobeField form={form} wardrobes={wardrobes} />
      <PropertyField {...described('type')}>
        <TypeChoice chosen={draft.type} onPress={(type) => choose({ type })} />
      </PropertyField>
      <PrimaryColorField form={form} />
      <ChoiceField form={form} property="pattern" options={PATTERNS} names={copy.patterns} />
      {canHave(draft.type, 'hasGraphic') && (
        <SwitchField
          label={copy.properties.hasGraphic}
          isOn={draft.hasGraphic === true}
          isUnsure={isUnsure('hasGraphic')}
          onChange={(hasGraphic) => change({ hasGraphic })}
        />
      )}
      <ChoiceField form={form} property="warmth" options={WARMTHS} names={copy.warmths} />
      <ChoiceField
        form={form}
        property="waterproofing"
        options={WATERPROOFINGS}
        names={copy.waterproofings}
      />
      <BlazerField form={form} />
      <PropertyField {...described('formality')}>
        <FormalityList chosen={draft.formality} onPress={(formality) => choose({ formality })} />
      </PropertyField>
      <OccasionsField form={form} />

      <OptionalFields form={form} />

      <BottomActions>
        <Button type="submit" disabled={isSaving} className="w-full">
          {'missing' in result ? copy.itemForm.missing[result.missing] : saveText}
        </Button>
      </BottomActions>
    </form>
  )
}

function OptionalFields({ form }: { form: ItemFormState }) {
  const { draft, change, isUnsure } = form
  const layer = { form, without: 'automatic' } as const

  return (
    <>
      <h2 className="mt-6 mb-1 text-section">{copy.itemForm.optional}</h2>
      <ChoiceField {...layer} property="bulk" options={BULKS} names={copy.bulk} />
      <ChoiceField {...layer} property="neckline" options={NECKLINES} names={copy.neckline} />
      <ChoiceField {...layer} property="zipStyle" options={ZIP_STYLES} names={copy.zipStyle} />
      <ChoiceField {...layer} property="layerRoom" options={LAYER_ROOMS} names={copy.layerRoom} />
      <ChoiceField {...layer} property="lightness" options={LIGHTNESS} names={copy.lightness} />
      <ChoiceField
        {...layer}
        property="colorStrength"
        options={COLOR_STRENGTHS}
        names={copy.colorStrength}
      />
      <ChoiceField {...layer} property="colorRole" options={COLOR_ROLES} names={copy.colorRole} />
      <ChoiceField
        {...layer}
        property="blazerStyle"
        options={BLAZER_STYLES}
        names={copy.blazerStyle}
      />
      <ChoiceField {...layer} property="wash" options={WASHES} names={copy.wash} />
      <ChoiceField {...layer} property="hood" options={HOODS} names={copy.hood} />
      <SecondaryColorField form={form} />
      <ChoiceField
        form={form}
        property="material"
        options={MATERIALS}
        names={copy.materials}
        without="none"
      />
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
    </>
  )
}
