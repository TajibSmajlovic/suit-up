import { useState, type ReactNode } from 'react'

import type { SpinStep } from '@/data/plan.ts'
import { dress } from '@/domain/figure.ts'
import type { Item } from '@/domain/item.ts'
import { piecesOf } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'
import { copy } from '@/lib/copy.ts'

import { FigureRoom } from './figure-room.tsx'
import type { Focus } from './figure.tsx'
import { LockBadge } from './lock-badge.tsx'
import { OutfitFigure } from './outfit-figure.tsx'
import { OutfitRails } from './outfit-rails.tsx'

/** The route gives the drawing, because the wardrobe owns it. */
export type RenderDrawing = (item: Item, className: string) => ReactNode

type OutfitListProps = {
  look: Look
  /** The turn that brings this outfit, until the last rail has stopped. */
  spin: SpinStep | undefined
  onStopped: (spin: SpinStep) => void
  drawing: RenderDrawing
  /** The piece to look at closely, while the rest of the figure is blurred. */
  focus: Focus | undefined
  onPress: (item: Item) => void
}

/**
 * The outfit on the figure, once every piece of it has a real drawing. Until then it stays on the rails that brought
 * it. Accessories that the figure does not wear are below.
 */
export function OutfitList(props: OutfitListProps) {
  const { look, spin, onStopped, drawing, focus, onPress } = props
  const { outfit, accessories, situation } = look
  const [firstIds] = useState(
    () => new Set([...piecesOf(outfit), ...accessories].map(({ id }) => id)),
  )
  const isNew = ({ id }: Item) => !firstIds.has(id)

  const layers = dress(outfit, accessories)
  const besideFigure = layers
    ? accessories.filter((item) => !layers.some((layer) => layer.item.id === item.id))
    : accessories

  const rails = (figureHeight?: number) => (
    <OutfitRails
      look={look}
      spin={spin}
      onStopped={onStopped}
      drawing={drawing}
      isNew={isNew}
      onPress={onPress}
      layers={layers}
      figureHeight={figureHeight}
    />
  )

  return (
    <div data-rolling={spin && ''} className="flex grow flex-col">
      {layers ? (
        <FigureRoom>
          {(height) => (
            <>
              {rails(height)}
              <OutfitFigure
                layers={layers}
                height={height}
                locked={situation.locked}
                focus={focus}
                isNew={isNew}
                onPress={onPress}
              />
            </>
          )}
        </FigureRoom>
      ) : (
        <div className="isolate -mx-6 mt-12">{rails()}</div>
      )}
      {besideFigure.length > 0 && (
        <section
          aria-labelledby="accessories"
          // They would give the outfit away before the rails do.
          className="reveal"
        >
          <h2 id="accessories" className="pt-6 pb-2.5 text-section">
            {copy.outfit.accessories}
          </h2>
          <ul className="grid grid-cols-4 gap-x-3 gap-y-4">
            {besideFigure.map((item) => (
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
    </div>
  )
}
