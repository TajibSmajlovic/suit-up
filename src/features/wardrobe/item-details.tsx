import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { canHave } from '@/domain/item-draft.ts'
import { OCCASIONS, type Item, type ItemStatus } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'
import { valueText } from '@/lib/value-text.ts'

import { ItemDrawing, ItemPhoto, ItemPicture } from './item-picture.tsx'
import { ItemStatusLabel } from './item-status-label.tsx'
import { SwitchField } from './property-field.tsx'

type ItemDetailsProps = {
  item: Item
  /** The name of its wardrobe, when that is not the open one. */
  otherWardrobe: string | undefined
  wear: ReactNode
  daysWorn: number | undefined
  /** Nothing for an item that cannot be worn now. */
  onSuitUp: (() => void) | undefined
  onStatusChange: (status: ItemStatus) => void
  onGraphicChange: (hasGraphic: boolean) => void
}

export function ItemDetails(props: ItemDetailsProps) {
  const { item, otherWardrobe, wear, daysWorn } = props
  const { onSuitUp, onStatusChange, onGraphicChange } = props
  const [showsPhoto, setShowsPhoto] = useState(false)
  const { drawingId, photoId } = item
  const hasSwitch = canHave(item.type, 'hasGraphic')
  // The facts and the switch have to be seen without scrolling.
  const height = hasSwitch ? 'h-[24dvh]' : 'h-[30dvh]'

  return (
    <>
      {photoId && showsPhoto ? (
        <ItemPhoto photoId={photoId} className={height} />
      ) : (
        <ItemDrawing item={item} className={`mx-auto w-full max-w-[280px] ${height}`} />
      )}

      <div className="mt-6 flex items-start gap-5">
        {photoId && (
          <SmallPicture
            label={showsPhoto ? copy.item.showDrawing : copy.item.showPhoto}
            onPress={() => setShowsPhoto(!showsPhoto)}
          >
            {showsPhoto ? (
              <ItemPicture imageId={drawingId} className="size-full object-contain p-1" />
            ) : (
              <ItemPicture imageId={photoId} className="size-full object-cover" />
            )}
          </SmallPicture>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-heading wrap-anywhere">{item.name}</h1>
          <ItemStatusLabel status={item.status} />
          <p className="text-pretty text-muted-foreground">{wear}</p>
          {otherWardrobe && item.status === 'clean' && (
            <p className="mt-1 text-pretty">{copy.item.closedWardrobe(otherWardrobe)}</p>
          )}
        </div>
      </div>

      <Facts item={item} daysWorn={daysWorn} />
      {item.notes && <p className="mt-4 wrap-anywhere">{item.notes}</p>}

      {hasSwitch && (
        <div className="mt-2">
          <SwitchField
            label={copy.properties.hasGraphic}
            isOn={item.hasGraphic === true}
            onChange={onGraphicChange}
          />
        </div>
      )}

      <BottomActions>
        {onSuitUp && (
          <Button onClick={onSuitUp} className="w-full">
            {copy.item.suitUp}
          </Button>
        )}
        <StatusButtons status={item.status} onChange={onStatusChange} />
        <Link
          to="/wardrobe/$itemId/edit"
          params={{ itemId: item.id }}
          search
          className={buttonVariants({ variant: 'secondary', className: 'grow px-5' })}
        >
          {copy.item.edit}
        </Link>
      </BottomActions>
    </>
  )
}

type SmallPictureProps = { label: string; onPress: () => void; children: ReactNode }

/** The other picture of the item. A tap swaps it with the large one. */
function SmallPicture({ label, onPress, children }: SmallPictureProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onPress}
      className="h-22 w-18 shrink-0 press overflow-hidden rounded-2xl bg-card"
    >
      {children}
    </button>
  )
}

/** What is worth knowing at a glance. The rest is in its form. */
function Facts({ item, daysWorn }: Pick<ItemDetailsProps, 'item' | 'daysWorn'>) {
  const { facts } = copy.item
  const rows = [
    [copy.properties.warmth, valueText('warmth', item)],
    [facts.rain, valueText('waterproofing', item)],
    [copy.properties.formality, copy.formalities[item.formality].name],
    [
      copy.properties.occasions,
      item.occasions.length === OCCASIONS.length
        ? copy.filters.everyOccasion
        : valueText('occasions', item),
    ],
    [copy.properties.material, valueText('material', item)],
    [copy.properties.brand, item.brand],
    [copy.properties.purchaseDate, valueText('purchaseDate', item)],
    [facts.wornInTotal, daysWorn && copy.item.days(daysWorn)],
  ] as const

  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 wrap-anywhere">
      {rows.map(
        ([name, value]) =>
          value && (
            <div key={name}>
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ),
      )}
    </dl>
  )
}

type StatusButtonsProps = { status: ItemStatus; onChange: (status: ItemStatus) => void }

function StatusButtons({ status, onChange }: StatusButtonsProps) {
  const labels = {
    clean: status === 'laundry' ? copy.item.isClean : copy.item.takeOut,
    laundry: copy.item.toLaundry,
    stored: copy.item.store,
  } as const satisfies Record<ItemStatus, string>

  return (['clean', 'laundry', 'stored'] as const)
    .filter((other) => other !== status)
    .map((other) => (
      <Button key={other} variant="secondary" className="grow px-5" onClick={() => onChange(other)}>
        {labels[other]}
      </Button>
    ))
}
