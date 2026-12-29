import { useRef, type PointerEvent, type ReactNode } from 'react'

import { OCCASIONS, type Occasion } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'

type OccasionChoiceProps = { chosen: Occasion; onChoose: (occasion: Occasion) => void }

/** A slider with one stop for each occasion. A tap on a stop does the same as a drag. */
export function OccasionChoice({ chosen, onChoose }: OccasionChoiceProps) {
  function follow({ buttons, clientX, currentTarget }: PointerEvent) {
    if (buttons !== 1) return

    const { left, width } = currentTarget.getBoundingClientRect()
    const stop = Math.floor(((clientX - left) / width) * OCCASIONS.length)
    const occasion = OCCASIONS[Math.min(Math.max(stop, 0), OCCASIONS.length - 1)]
    if (occasion && occasion !== chosen) onChoose(occasion)
  }

  return (
    <fieldset
      aria-label={copy.filters.occasion}
      // A drag on the slider is not also a swipe on the screen around it.
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={follow}
      className="relative grid h-13 min-w-0 touch-pan-y auto-cols-fr grid-flow-col rounded-full bg-card/55 p-1"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-full bg-card shadow-control slider-thumb"
        style={{
          width: `calc((100% - 0.5rem) / ${OCCASIONS.length})`,
          translate: `${OCCASIONS.indexOf(chosen) * 100}%`,
        }}
      />
      {OCCASIONS.map((occasion) => (
        <button
          key={occasion}
          type="button"
          aria-pressed={occasion === chosen}
          onClick={() => onChoose(occasion)}
          className="relative -my-1 grid place-items-center text-sm text-muted-foreground aria-pressed:font-bold aria-pressed:text-foreground"
        >
          {copy.occasions[occasion]}
        </button>
      ))}
    </fieldset>
  )
}

/** In px. A shorter or a steeper move is a tap, or a scroll. */
const SHORTEST_SWIPE = 60

type OccasionSwipeProps = OccasionChoiceProps & { className: string; children: ReactNode }

/** A swipe to the side anywhere on it leads to the next occasion, as on a camera. */
export function OccasionSwipe({ chosen, onChoose, className, children }: OccasionSwipeProps) {
  const start = useRef<{ x: number; y: number }>(undefined)

  function begin({ clientX: x, clientY: y, target, currentTarget }: PointerEvent) {
    // React also reports what happens in a sheet, because the sheet is a child of this in the code.
    const isOnScreen = target instanceof Node && currentTarget.contains(target)
    start.current = isOnScreen ? { x, y } : undefined
  }

  function end({ clientX, clientY }: PointerEvent) {
    if (!start.current) return

    const toTheRight = clientX - start.current.x
    const down = clientY - start.current.y
    start.current = undefined
    if (Math.abs(toTheRight) < SHORTEST_SWIPE || Math.abs(toTheRight) < 2 * Math.abs(down)) return

    const next = OCCASIONS[OCCASIONS.indexOf(chosen) - Math.sign(toTheRight)]
    if (next) onChoose(next)
  }

  return (
    <div
      onPointerDown={begin}
      onPointerUp={end}
      onPointerCancel={() => {
        start.current = undefined
      }}
      className={`touch-pan-y ${className}`}
    >
      {children}
    </div>
  )
}
