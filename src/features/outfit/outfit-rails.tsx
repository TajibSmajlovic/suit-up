import { useEffect, useRef } from 'react'

import type { Spin } from '@/data/plan.ts'
import { MAIN_SLOTS, type MainSlot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import type { Look } from '@/domain/plan.ts'
import { cleanIn } from '@/domain/situation.ts'

import { LockBadge } from './lock-badge.tsx'
import type { RenderDrawing } from './outfit-list.tsx'
import { reelOf, type Turn } from './reel.ts'

declare module 'react' {
  interface CSSProperties {
    /** For `spin-rail` and `rail-cell` in src/motion.css. */
    '--steps'?: number
    '--position'?: number
  }
}

/** Trousers need the most room, footwear the least. */
const HEIGHTS: Record<MainSlot, string> = {
  outer: 'h-24',
  middle: 'h-22',
  base: 'h-22',
  bottom: 'h-28',
  footwear: 'h-18',
}

/** The first rail stops first. Each one below it goes further and longer. */
const FIRST_RAIL = { steps: 8, duration: 900 }
const NEXT_RAIL = { steps: 2, duration: 225 }

type OutfitRailsProps = {
  look: Look
  /** Nothing while the outfit stands still. */
  spin: Spin | undefined
  onStopped: (spin: Spin) => void
  drawing: RenderDrawing
  /** It came while the outfit was on the screen, so it moves in and the others stay still. */
  isNew: (item: Item) => boolean
  onPress: (item: Item) => void
  /** Then the chosen pieces make room for the figure once the rails have stopped. */
  leadsToFigure: boolean
}

/** The outfit from head to toe. Each rail holds the clothes of one slot, with the chosen piece in the middle. */
export function OutfitRails(props: OutfitRailsProps) {
  const { look, spin, onStopped, drawing, isNew, onPress, leadsToFigure } = props
  const list = useRef<HTMLUListElement>(null)
  const { outfit, situation } = look
  const rails = MAIN_SLOTS.flatMap((slot) => {
    const item = outfit[slot]

    return item ? [{ slot, item, isLocked: situation.locked.includes(item.id) }] : []
  })
  const isBehindFigure = leadsToFigure && !spin
  const moving = spin ? rails.filter(({ isLocked }) => !isLocked) : []

  useEffect(() => {
    if (!spin || !list.current) return
    list.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const animations = list.current
      .getAnimations({ subtree: true })
      .filter((animation) => animation instanceof CSSAnimation)

    // An animation is also settled when it was cut short, such as by leaving the screen.
    void Promise.allSettled(animations.map(({ finished }) => finished)).then(() => onStopped(spin))
  }, [spin, onStopped])

  return (
    <ul
      ref={list}
      aria-hidden={isBehindFigure}
      className="col-start-1 row-start-1 flex min-w-0 scroll-mt-4 scroll-mb-[calc(var(--spacing-nav)+5rem)] flex-col justify-evenly gap-2"
    >
      {rails.map(({ slot, item, isLocked }) => {
        const order = moving.findIndex((rail) => rail.slot === slot)
        const turn: Turn | undefined =
          spin && order !== -1
            ? { from: spin.from?.[slot], steps: FIRST_RAIL.steps + order * NEXT_RAIL.steps }
            : undefined
        const cells = reelOf(cleanIn(slot, situation), item, turn)

        return (
          <li key={slot} className={`relative overflow-x-clip ${HEIGHTS[slot]}`}>
            <div
              className={`absolute inset-0 ${turn ? 'spin-rail' : ''}`}
              style={
                turn && {
                  '--steps': turn.steps,
                  animationDuration: `${FIRST_RAIL.duration + order * NEXT_RAIL.duration}ms`,
                }
              }
            >
              {cells.map(({ position, piece }) =>
                position === 0 ? (
                  <div
                    key={item.id}
                    // It fades while the figure appears, so the middle is never empty.
                    className={`absolute inset-0 transition-[opacity,visibility] duration-250 ${isBehindFigure ? 'invisible opacity-0' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => onPress(item)}
                      className={`absolute inset-0 grid w-full press grid-cols-[1fr_120px_1fr] grid-rows-[100%] items-center text-left text-sm ${isNew(item) ? 'arrive' : ''}`}
                    >
                      {drawing(item, 'col-start-2 size-full')}
                      <span
                        className={`mr-6 ml-2 line-clamp-3 font-medium wrap-anywhere transition-opacity duration-250 ${spin || leadsToFigure ? 'opacity-0' : ''}`}
                      >
                        {item.name}
                      </span>
                      {isLocked && (
                        <span className="absolute inset-y-0 left-1/2 -ml-[60px] w-[120px]">
                          <LockBadge />
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div
                    key={position}
                    aria-hidden="true"
                    className={`rail-cell ${spin ? '' : 'rail-cell-aside'}`}
                    style={{ '--position': position }}
                  >
                    {drawing(piece, 'size-full')}
                  </div>
                ),
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
