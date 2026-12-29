import { useEffect, useRef, type CSSProperties } from 'react'

import type { SpinStep } from '@/data/plan.ts'
import { orderIn, type FigureLayer } from '@/domain/figure.ts'
import { MAIN_SLOTS, type MainSlot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import type { Look } from '@/domain/plan.ts'
import { cleanIn } from '@/domain/situation.ts'

import { LockBadge } from './lock-badge.tsx'
import type { RenderDrawing } from './outfit-list.tsx'
import { reelOf, type Turn } from './reel.ts'
import { moveToFigure, placeRails, RAIL_HEIGHTS, sizeOnRail } from './stage.ts'

declare module 'react' {
  interface CSSProperties {
    /** For the parts of Suit up in src/motion.css. */
    '--steps'?: number
    '--position'?: number
    '--duration'?: string
    '--order'?: number
    '--start-shift'?: string
    '--start-top'?: string
    '--start-opacity'?: string
  }
}

/** The first rail stops first. Each one below it goes further and longer. */
const FIRST_RAIL = { steps: 8, duration: 800 }
const NEXT_RAIL = { steps: 2, duration: 110 }

type OutfitRailsProps = {
  look: Look
  /** Nothing while the outfit stands still. */
  spin: SpinStep | undefined
  onStopped: (spin: SpinStep) => void
  drawing: RenderDrawing
  /** It came while the outfit was on the screen, so it moves in and the others stay still. */
  isNew: (item: Item) => boolean
  onPress: (item: Item) => void
  /** What the figure wears. Then the chosen pieces go to it once the rails have stopped. */
  layers: readonly FigureLayer[] | undefined
  /** In px, when there is one. */
  figureHeight: number | undefined
}

/** The outfit from head to toe. Each rail holds the clothes of one slot, with the chosen piece in the middle. */
export function OutfitRails(props: OutfitRailsProps) {
  const { look, spin, onStopped, drawing, isNew, onPress, layers, figureHeight } = props
  const list = useRef<HTMLUListElement>(null)
  const { outfit, situation } = look
  const rails = MAIN_SLOTS.flatMap((slot) => {
    const item = outfit[slot]

    return item ? [{ slot, item, isLocked: situation.locked.includes(item.id) }] : []
  })
  const { height, tops } = placeRails(
    rails.map(({ slot }) => slot),
    figureHeight,
  )
  const isRolling = spin !== undefined
  const wornAt = isRolling ? undefined : figureHeight
  const isOnFigure = wornAt !== undefined
  const turning = spin && spin !== 'starting' ? spin : undefined
  const moving = turning ? rails.filter(({ isLocked }) => !isLocked) : []

  useEffect(() => {
    if (isRolling) list.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isRolling])

  useEffect(() => {
    if (!turning || !list.current) return
    const animations = list.current
      .getAnimations({ subtree: true })
      .filter(
        (animation) => animation instanceof CSSAnimation && animation.animationName === 'spin-rail',
      )

    // An animation is also settled when it was cut short, such as by leaving the screen.
    void Promise.allSettled(animations.map(({ finished }) => finished)).then(() =>
      onStopped(turning),
    )
  }, [turning, onStopped])

  return (
    <ul
      ref={list}
      data-rails
      aria-hidden={isOnFigure}
      // The pieces fly over the figure, and a tap between them reaches it.
      className="pointer-events-none relative z-1 col-start-1 row-start-1 min-w-0 scroll-mt-4 scroll-mb-[calc(var(--spacing-nav)+5rem)]"
      style={{ height }}
    >
      {rails.map(({ slot, item, isLocked }) => {
        const top = tops[slot] ?? 0
        const wornAs = layers ? orderIn(layers, item) : 0
        const passing = turning?.passing[slot]
        const order = moving.findIndex((rail) => rail.slot === slot)
        const turn: Turn | undefined =
          turning && order !== -1
            ? {
                from: passing?.id ?? turning.from?.[slot],
                steps: FIRST_RAIL.steps + order * NEXT_RAIL.steps,
              }
            : undefined
        const cells = reelOf(cleanIn(slot, situation), item, turn)

        return (
          <li
            key={slot}
            className="absolute inset-x-0 top-0 rail overflow-x-clip"
            style={{
              height: RAIL_HEIGHTS[slot],
              translate: `0 ${top}px`,
              zIndex: wornAs,
              '--order': wornAs,
              '--start-top': `${passing?.top ?? top}px`,
              '--start-opacity': passing ? 'var(--passing)' : '0',
            }}
          >
            <div
              className={`absolute inset-0 ${turn ? 'spin-rail' : ''}`}
              style={
                turn && {
                  '--steps': turn.steps,
                  '--start-shift': `${passing?.shift ?? 0}px`,
                  '--duration': `${FIRST_RAIL.duration + order * NEXT_RAIL.duration}ms`,
                }
              }
            >
              {cells.map(({ position, piece }) =>
                position === 0 ? (
                  <div key={item.id} className={`absolute inset-0 ${layers ? 'until-worn' : ''}`}>
                    <button
                      type="button"
                      onClick={() => onPress(item)}
                      className={`pointer-events-auto absolute inset-0 grid w-full press grid-cols-[1fr_120px_1fr] grid-rows-[100%] items-center text-left text-sm ${isNew(item) ? 'arrive' : ''}`}
                    >
                      <span
                        className="col-start-2 justify-self-center to-figure"
                        style={pieceStyle({ slot, item, top, wornAt })}
                      >
                        {drawing(item, 'size-full')}
                      </span>
                      <span
                        className={`mr-6 ml-2 line-clamp-3 font-medium wrap-anywhere ${layers ? 'opacity-0' : 'reveal'}`}
                      >
                        {item.name}
                      </span>
                      {isLocked && (
                        <span
                          className={`absolute inset-y-0 left-1/2 -ml-[60px] w-[120px] ${isOnFigure ? 'opacity-0' : ''}`}
                        >
                          <LockBadge />
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div
                    key={position}
                    aria-hidden="true"
                    className="rail-cell beside"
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

type PiecePlace = {
  slot: MainSlot
  item: Item
  top: number
  /** The height of the figure that wears it, or nothing while it is on its rail. */
  wornAt: number | undefined
}

/** `to-figure` in src/motion.css moves the piece between the two places. */
function pieceStyle({ slot, item, top, wornAt }: PiecePlace): CSSProperties {
  const size = sizeOnRail(slot, item.figure)
  if (wornAt === undefined || !item.figure) return size
  const { x, y, scale } = moveToFigure({ slot, top }, item.figure, wornAt)

  return { ...size, translate: `${x}px ${y}px`, scale }
}
