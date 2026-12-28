import { useState, type ReactNode } from 'react'

import { LockIcon } from '@/components/icons.tsx'
import type { Item, ItemId } from '@/domain/item.ts'
import { piecesOf } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'
import { copy } from '@/lib/copy.ts'

/** The route gives the drawing, because the wardrobe owns it. */
export type RenderDrawing = (item: Item, className: string) => ReactNode

type OutfitListProps = {
  look: Look
  drawing: RenderDrawing
  onPress: (item: Item) => void
}

/**
 * The outfit as a list of drawings. The figure of phase 3 takes its place: it needs the same outfit, the same
 * locks and the same tap on an item.
 */
export function OutfitList({ look, drawing, onPress }: OutfitListProps) {
  const pieces = piecesOf(look.outfit)
  const [firstIds] = useState(() => new Set([...pieces, ...look.accessories].map(({ id }) => id)))

  const tile = (item: Item, height: string) => (
    <PieceTile
      key={item.id}
      item={item}
      isLocked={look.situation.locked.includes(item.id)}
      isNew={!firstIds.has(item.id)}
      drawing={drawing(item, `w-full ${height}`)}
      onPress={() => onPress(item)}
    />
  )

  return (
    <>
      <ul className="-mx-4 mt-4 grid grid-cols-3 gap-x-2 gap-y-4">
        {pieces.map((item) => tile(item, 'h-32'))}
      </ul>
      {look.accessories.length > 0 && (
        <section aria-labelledby="accessories">
          <h2 id="accessories" className="pt-6 pb-2.5 text-section">
            {copy.outfit.accessories}
          </h2>
          <ul className="-mx-4 grid grid-cols-4 gap-x-2 gap-y-4">
            {look.accessories.map((item) => tile(item, 'h-16'))}
          </ul>
        </section>
      )}
    </>
  )
}

type PieceTileProps = {
  item: { id: ItemId; name: string }
  isLocked: boolean
  /** It came while the outfit was on the screen, so it moves in and the others stay still. */
  isNew: boolean
  drawing: ReactNode
  onPress: () => void
}

function PieceTile({ item, isLocked, isNew, drawing, onPress }: PieceTileProps) {
  return (
    <li className={`min-w-0 ${isNew ? 'arrive' : ''}`}>
      <button
        type="button"
        onClick={onPress}
        className="relative flex w-full press flex-col items-center rounded-2xl text-center text-sm"
      >
        {drawing}
        <span className="mt-2 font-medium wrap-anywhere">{item.name}</span>
        {isLocked && (
          <span className="absolute top-0 right-2 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
            <LockIcon />
            <span className="sr-only">{copy.outfit.locked}</span>
          </span>
        )}
      </button>
    </li>
  )
}
