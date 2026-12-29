import { LockIcon } from '@/components/icons.tsx'
import { FIGURE, type FigureLayer, type WornItem } from '@/domain/figure.ts'
import type { Slot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { copy } from '@/lib/copy.ts'

import { Figure, type Focus } from './figure.tsx'

type Side = 'left' | 'right'

/** Beside which part of the figure the name of a piece stands, in the units of the figure. */
const NAMES: Record<Slot, { side: Side; at: number }> = {
  hat: { side: 'right', at: 30 },
  outer: { side: 'right', at: 115 },
  middle: { side: 'right', at: 170 },
  base: { side: 'right', at: 215 },
  watch: { side: 'right', at: 288 },
  bottom: { side: 'right', at: 370 },
  umbrella: { side: 'right', at: 450 },
  footwear: { side: 'right', at: 560 },
  glasses: { side: 'left', at: 62 },
  scarf: { side: 'left', at: 130 },
  belt: { side: 'left', at: 260 },
  gloves: { side: 'left', at: 310 },
  bag: { side: 'left', at: 380 },
}
/** The dark label of a locked piece ends before the edge of the phone, and its text stays in line with the others. */
const LOCKED: Record<Side, string> = {
  left: 'ml-2 bg-primary text-primary-foreground',
  right: 'mr-2 bg-primary text-primary-foreground',
}

/** Below the last name on the left. */
const FEET = 580

/** In px. The weather and Settings stand beside the head, so the names begin below them. */
const HEADROOM: Record<Side, number> = { left: 146, right: 46 }

type OutfitFigureProps = {
  layers: readonly FigureLayer[]
  /** In px. */
  height: number
  locked: readonly Item['id'][]
  focus: Focus | undefined
  isNew: (item: Item) => boolean
  onPress: (item: Item) => void
}

/** The outfit on the figure, in the middle of its rails, with the name of each piece beside it. */
export function OutfitFigure(props: OutfitFigureProps) {
  const { layers, height, locked, focus, isNew, onPress } = props
  const items = layers
    .map(({ item }) => item)
    .toSorted((one, other) => NAMES[slotOf(one)].at - NAMES[slotOf(other)].at)
  const names = (side: Side) => (
    <Names
      side={side}
      figureHeight={height}
      items={items.filter((item) => NAMES[slotOf(item)].side === side)}
      locked={locked}
      onPress={onPress}
    />
  )

  return (
    <div className="col-start-1 row-start-1 grid grid-cols-[1fr_auto_1fr]">
      {names('left')}
      <Figure layers={layers} height={height} focus={focus} isNew={isNew} onPress={onPress} />
      {names('right')}
    </div>
  )
}

type NamesProps = Pick<OutfitFigureProps, 'locked' | 'onPress'> & {
  side: Side
  /** In px. */
  figureHeight: number
  items: readonly WornItem[]
}

/** The free room is shared so that each name is near its piece, and two names never cover each other. */
function Names({ side, figureHeight, items, locked, onPress }: NamesProps) {
  const isLocked = ({ id }: Item) => locked.includes(id)
  const top = (HEADROOM[side] / figureHeight) * FIGURE.height
  const heights = items.map((item) => Math.max(top, NAMES[slotOf(item)].at))

  return (
    <ul className="reveal flex min-w-0 flex-col" style={{ paddingTop: HEADROOM[side] }}>
      {items.map((item, index) => (
        <li
          key={item.id}
          className="flex shrink-0 flex-col justify-end"
          style={{ flexGrow: (heights[index] ?? 0) - (heights[index - 1] ?? top) }}
        >
          <button
            type="button"
            onClick={() => onPress(item)}
            className={`min-h-12 max-w-full press rounded-xl px-1.5 py-0.5 text-sm font-medium ${side === 'left' ? 'self-end text-right' : 'self-start text-left'} ${isLocked(item) ? LOCKED[side] : ''}`}
          >
            <span className="line-clamp-3 wrap-anywhere">
              {isLocked(item) && (
                <span className="mr-1 inline-block align-[-3px]">
                  <LockIcon />
                </span>
              )}
              {item.name}
            </span>
            {isLocked(item) && <span className="sr-only">{copy.outfit.locked}</span>}
          </button>
        </li>
      ))}
      <li aria-hidden="true" style={{ flexGrow: FEET - (heights.at(-1) ?? top) }} />
    </ul>
  )
}
