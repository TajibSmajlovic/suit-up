import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { smallImagesQuery } from '@/data/items.ts'
import { MAIN_SLOTS } from '@/domain/item-types.ts'
import { cleanIn, type Situation } from '@/domain/situation.ts'

import type { RenderDrawing } from './outfit-list.tsx'
import { REACH } from './reel.ts'
import { placeRails, RAIL_HEIGHTS } from './stage.ts'

/** They pass this many cells and then rest, so a phone that is left lying does not work forever. */
const STEPS = 8

/** The first rail needs this long, in seconds. Each one below it is slower, so new neighbors keep meeting. */
const FIRST_RAIL = 56
const NEXT_RAIL = 9

/** With fewer clothes than this on a rail, there is a gap between two rounds of them. */
const SMALLEST_ROUND = 4

type PassingClothesProps = {
  situation: Situation
  /** In px. */
  figureHeight: number
  drawing: RenderDrawing
}

/**
 * The wardrobe, faded, passes slowly behind the bare figure. The clothes are on the rails of Suit up, and a tap on it
 * only wakes them up: they get their color and roll on from where they are.
 */
export function PassingClothes({ situation, figureHeight, drawing }: PassingClothesProps) {
  // Other clothes each time that the screen opens.
  const [chance] = useState(Math.random)
  const rails = MAIN_SLOTS.flatMap((slot) => {
    const clothes = cleanIn(slot, situation)
    const round = Math.max(clothes.length, SMALLEST_ROUND)
    const first = Math.floor(chance * round)
    const cells = Array.from({ length: STEPS + 2 * REACH + 1 }, (_, index) => ({
      position: index - REACH,
      piece: clothes[(first + index) % round],
    }))

    return clothes.length > 0 ? [{ slot, cells }] : []
  })
  const pieces = rails.flatMap(({ cells }) => cells.flatMap(({ piece }) => piece ?? []))
  const { data: areReady } = useQuery(smallImagesQuery(pieces))
  if (!areReady) return null

  const { tops } = placeRails(
    rails.map(({ slot }) => slot),
    figureHeight,
  )

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative col-start-1 row-start-1 passing"
    >
      {rails.map(({ slot, cells }, order) => (
        <div
          key={slot}
          data-passing={slot}
          className="absolute inset-x-0 overflow-x-clip"
          style={{ top: tops[slot], height: RAIL_HEIGHTS[slot] }}
        >
          <div
            className="absolute inset-0 pass-by"
            style={{ '--steps': STEPS, '--duration': `${FIRST_RAIL + order * NEXT_RAIL}s` }}
          >
            {cells.map(
              ({ position, piece }) =>
                piece && (
                  <div
                    key={position}
                    data-piece={piece.id}
                    className="rail-cell"
                    style={{ '--position': position }}
                  >
                    {drawing(piece, 'size-full')}
                  </div>
                ),
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
