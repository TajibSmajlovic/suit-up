import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { canHave } from '@/domain/item-draft.ts'
import type { Item, ItemStatus } from '@/domain/item.ts'
import { copy, joinFacts } from '@/lib/copy.ts'
import { formatDay } from '@/lib/format-day.ts'
import { blazerFit } from '@/lib/value-text.ts'

import { ItemDrawing, ItemPhoto, ItemPicture } from './item-picture.tsx'
import { ItemStatusLabel } from './item-status-label.tsx'
import { SwitchField } from './property-field.tsx'

type ItemDetailsProps = {
  item: Item
  /** Its wardrobe, when there are several. */
  place: Readonly<{ name: string; isOpen: boolean }> | undefined
  /** The day it was last worn, in words. */
  lastWorn: string | undefined
  /** Nothing for an item that cannot be worn now. */
  onSuitUp: (() => void) | undefined
  onStatusChange: (status: ItemStatus) => void
  onGraphicChange: (hasGraphic: boolean) => void
}

export function ItemDetails(props: ItemDetailsProps) {
  const { item, place, lastWorn, onSuitUp, onStatusChange, onGraphicChange } = props
  const [showsPhoto, setShowsPhoto] = useState(false)
  const { drawingId, photoId } = item
  const hasSwitch = canHave(item.type, 'hasGraphic')
  // The switch has to be seen without scrolling.
  const height = hasSwitch ? 'h-[30dvh]' : 'h-[38dvh]'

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
          <Facts item={item} place={place} lastWorn={lastWorn} />
        </div>
      </div>

      {hasSwitch && (
        <div className="mt-3">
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

function Facts({ item, place, lastWorn }: Pick<ItemDetailsProps, 'item' | 'place' | 'lastWorn'>) {
  const { formality, occasions, brand, material, purchaseDate, notes, status } = item
  const kind = [copy.types[item.type], material && copy.materials[material], brand]
  const weather = [
    'warmth' in item && copy.item.warmth(copy.warmths[item.warmth]),
    'waterproofing' in item && copy.waterproofings[item.waterproofing],
  ]
  const level = [copy.item.formality(formality), copy.formalities[formality].name]

  return (
    <div className="mt-1 wrap-anywhere">
      <p>{joinFacts(kind)}</p>
      <p>{joinFacts(weather)}</p>
      {(item.type === 'jacket' || item.type === 'coat') && (
        <p>{copy.item.overBlazer(copy.blazerFit[blazerFit(item.fitsOverBlazer)])}</p>
      )}
      <p>{joinFacts(level)}</p>
      <p className="text-muted-foreground">
        {copy.item.occasions(occasions.map((occasion) => copy.occasions[occasion]))}
      </p>
      {place && (
        <p className="text-pretty text-muted-foreground">
          {place.isOpen || status !== 'clean'
            ? copy.item.wardrobe(place.name)
            : copy.item.closedWardrobe(place.name)}
        </p>
      )}
      <p className="text-muted-foreground">
        {lastWorn ? copy.item.lastWorn(lastWorn) : copy.item.neverWorn}
      </p>
      {purchaseDate && (
        <p className="text-muted-foreground">{copy.item.bought(formatDay(purchaseDate))}</p>
      )}
      {notes && <p className="mt-3">{notes}</p>}
    </div>
  )
}

type StatusButtonsProps = { status: ItemStatus; onChange: (status: ItemStatus) => void }

/** Offers the two statuses the item does not have now. */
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
