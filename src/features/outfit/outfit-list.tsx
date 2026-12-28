import { useState, type ReactNode } from 'react'

import type { Spin } from '@/data/plan.ts'
import type { Item } from '@/domain/item.ts'
import { piecesOf } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'
import { copy } from '@/lib/copy.ts'

import { LockBadge } from './lock-badge.tsx'
import { OutfitRails } from './outfit-rails.tsx'

/** The route gives the drawing, because the wardrobe owns it. */
export type RenderDrawing = (item: Item, className: string) => ReactNode

type OutfitListProps = {
  look: Look
  /** The turn that brings this outfit, until the last rail has stopped. */
  spin: Spin | undefined
  onStopped: (spin: Spin) => void
  drawing: RenderDrawing
  onPress: (item: Item) => void
}

/**
 * The clothes on rails, and the accessories below them. The figure of phase 3 takes the middle of the rails: it
 * needs the same outfit, the same locks and the same tap on an item.
 */
export function OutfitList({ look, spin, onStopped, drawing, onPress }: OutfitListProps) {
  const { outfit, accessories, situation } = look
  const [firstIds] = useState(
    () => new Set([...piecesOf(outfit), ...accessories].map(({ id }) => id)),
  )
  const isNew = ({ id }: Item) => !firstIds.has(id)

  return (
    <>
      <OutfitRails
        look={look}
        spin={spin}
        onStopped={onStopped}
        drawing={drawing}
        isNew={isNew}
        onPress={onPress}
      />
      {accessories.length > 0 && (
        <section
          aria-labelledby="accessories"
          // They would give the outfit away before the rails do.
          className={`transition-opacity duration-250 ${spin ? 'invisible opacity-0' : ''}`}
        >
          <h2 id="accessories" className="pt-6 pb-2.5 text-section">
            {copy.outfit.accessories}
          </h2>
          <ul className="grid grid-cols-4 gap-x-3 gap-y-4">
            {accessories.map((item) => (
              <li key={item.id} className={`min-w-0 ${isNew(item) ? 'arrive' : ''}`}>
                <button
                  type="button"
                  onClick={() => onPress(item)}
                  className="relative flex w-full press flex-col items-center rounded-2xl text-center text-sm"
                >
                  {drawing(item, 'w-full h-16')}
                  <span className="mt-2 font-medium wrap-anywhere">{item.name}</span>
                  {situation.locked.includes(item.id) && <LockBadge />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
