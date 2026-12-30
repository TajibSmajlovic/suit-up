import type { ReactNode } from 'react'

import { NightIcon } from '@/components/icons.tsx'
import type { Item } from '@/domain/item.ts'
import type { PastDay, PastOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'
import { namePastDay } from '@/lib/days.ts'

/** The route gives the drawing, because the wardrobe owns it. */
export type RenderDrawing = (item: Item, className: string) => ReactNode

type HistoryListProps = {
  days: readonly PastDay[]
  today: string
  drawing: RenderDrawing
  onPress: (outfit: PastOutfit) => void
}

export function HistoryList({ days, today, drawing, onPress }: HistoryListProps) {
  return days.map(({ day, outfits }) => (
    // The browser skips the days that are not on the screen, because a year has thousands of drawings. It also cuts off
    // what reaches out of a day, so the day itself is as wide as its cards.
    <section
      key={day}
      aria-labelledby={day}
      className="-mx-2 [contain-intrinsic-size:auto_12rem] [content-visibility:auto]"
    >
      <h2 id={day} className="px-2 pt-6 pb-2.5 text-section first-letter:uppercase">
        {namePastDay(day, today)}
      </h2>
      <ul className="flex flex-col gap-2">
        {outfits.map((outfit) => (
          <li key={`${outfit.worn.part} ${outfit.worn.occasion}`}>
            <OutfitCard outfit={outfit} drawing={drawing} onPress={() => onPress(outfit)} />
          </li>
        ))}
      </ul>
    </section>
  ))
}

type OutfitCardProps = { outfit: PastOutfit; drawing: RenderDrawing; onPress: () => void }

function OutfitCard({ outfit, drawing, onPress }: OutfitCardProps) {
  const { worn, pieces, accessories, deleted } = outfit
  const isNight = worn.part === 'night'
  const names = [...pieces, ...accessories].map(({ name }) => name)

  return (
    <button
      type="button"
      aria-label={copy.history.open(copy.occasions[worn.occasion], isNight, names)}
      onClick={onPress}
      className="w-full press rounded-3xl bg-card px-4 pt-3 pb-4 text-left"
    >
      <span className="flex items-start justify-between gap-3 text-muted-foreground">
        <span className="flex shrink-0 items-center gap-1.5">
          {copy.occasions[worn.occasion]}
          {isNight && <NightIcon />}
        </span>
        <span className="flex flex-wrap justify-end gap-2">
          {accessories.map((item) => (
            <span key={item.id}>{drawing(item, 'h-8 w-9')}</span>
          ))}
        </span>
      </span>
      <span className="mt-2 grid grid-cols-5 gap-1.5">
        {pieces.map((item) => (
          <span key={item.id}>{drawing(item, 'h-20 w-full')}</span>
        ))}
      </span>
      {deleted > 0 && (
        <span className="mt-2 block text-sm text-muted-foreground">
          {copy.history.deleted(deleted)}
        </span>
      )}
    </button>
  )
}
