import { LockIcon } from '@/components/icons.tsx'
import type { FigureLayer, WornItem } from '@/domain/figure.ts'
import type { Slot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { copy } from '@/lib/copy.ts'

import { Figure, type Focus } from './figure.tsx'
import { FIGURE_HEIGHT } from './stage.ts'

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
/** Below the last name on the left. */
const FEET = 580

type OutfitFigureProps = {
  layers: readonly FigureLayer[]
  locked: readonly Item['id'][]
  focus: Focus | undefined
  isNew: (item: Item) => boolean
  onPress: (item: Item) => void
}

/** The outfit on the figure, in the middle of its rails, with the name of each piece beside it. */
export function OutfitFigure({ layers, locked, focus, isNew, onPress }: OutfitFigureProps) {
  const items = layers
    .map(({ item }) => item)
    .toSorted((one, other) => NAMES[slotOf(one)].at - NAMES[slotOf(other)].at)
  const names = (side: Side) => (
    <Names
      side={side}
      items={items.filter((item) => NAMES[slotOf(item)].side === side)}
      locked={locked}
      onPress={onPress}
    />
  )

  return (
    <div className="col-start-1 row-start-1 grid grid-cols-[1fr_auto_1fr]">
      {names('left')}
      <Figure
        layers={layers}
        height={FIGURE_HEIGHT}
        focus={focus}
        isNew={isNew}
        onPress={onPress}
      />
      {names('right')}
    </div>
  )
}

type NamesProps = Pick<OutfitFigureProps, 'locked' | 'onPress'> & {
  side: Side
  items: readonly WornItem[]
}

/** The free room is shared so that each name is near its piece, and two names never cover each other. */
function Names({ side, items, locked, onPress }: NamesProps) {
  const isLocked = ({ id }: Item) => locked.includes(id)
  const heights = items.map((item) => NAMES[slotOf(item)].at)

  return (
    <ul className="reveal flex min-w-0 flex-col">
      {items.map((item, index) => (
        <li
          key={item.id}
          className="flex shrink-0 flex-col justify-end"
          style={{ flexGrow: (heights[index] ?? 0) - (heights[index - 1] ?? 0) }}
        >
          <button
            type="button"
            onClick={() => onPress(item)}
            className={`min-h-12 max-w-full press rounded-xl px-1.5 py-0.5 text-sm font-medium ${side === 'left' ? 'self-end text-right' : 'self-start text-left'} ${isLocked(item) ? 'bg-primary text-primary-foreground' : ''}`}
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
      <li aria-hidden="true" style={{ flexGrow: FEET - (heights.at(-1) ?? 0) }} />
    </ul>
  )
}
