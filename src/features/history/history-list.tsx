import type { ReactNode } from 'react'

import type { Item } from '@/domain/item.ts'
import type { PastDay, PastOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'
import { namePastDay } from '@/lib/days.ts'

/** The route gives the drawing, because the wardrobe owns it. */
export type RenderItem = (item: Item, className: string) => ReactNode

type HistoryListProps = {
  days: readonly PastDay[]
  today: string
  drawing: RenderItem
  onPress: (outfit: PastOutfit) => void
}

/** What was worn, day by day. The figure of phase 3 takes the place of the row of drawings. */
export function HistoryList({ days, today, drawing, onPress }: HistoryListProps) {
  return days.map(({ day, outfits }) => (
    // The browser skips the days that are not on the screen, because a year has thousands of drawings.
    <section
      key={day}
      aria-labelledby={day}
      className="[contain-intrinsic-size:auto_12rem] [content-visibility:auto]"
    >
      <h2 id={day} className="pt-6 pb-2.5 text-section first-letter:uppercase">
        {namePastDay(day, today)}
      </h2>
      <ul className="flex flex-col gap-2">
        {outfits.map((outfit) => (
          <li key={outfit.worn.occasion}>
            <OutfitCard outfit={outfit} drawing={drawing} onPress={() => onPress(outfit)} />
          </li>
        ))}
      </ul>
    </section>
  ))
}

type OutfitCardProps = { outfit: PastOutfit; drawing: RenderItem; onPress: () => void }

function OutfitCard({ outfit, drawing, onPress }: OutfitCardProps) {
  const { worn, pieces, accessories, deleted } = outfit
  const names = [...pieces, ...accessories].map(({ name }) => name)

  return (
    <button
      type="button"
      aria-label={copy.history.open(copy.occasions[worn.occasion], names)}
      onClick={onPress}
      className="w-full press rounded-3xl bg-card px-4 pt-3 pb-4 text-left"
    >
      <span className="block text-muted-foreground">{copy.occasions[worn.occasion]}</span>
      <span className="mt-2 grid grid-cols-5 gap-1.5">
        {pieces.map((item) => (
          <span key={item.id}>{drawing(item, 'h-20 w-full')}</span>
        ))}
      </span>
      {accessories.length > 0 && (
        <span className="mt-3 flex flex-wrap gap-3">
          {accessories.map((item) => (
            <span key={item.id}>{drawing(item, 'h-9 w-11')}</span>
          ))}
        </span>
      )}
      {deleted > 0 && (
        <span className="mt-2 block text-sm text-muted-foreground">
          {copy.history.deleted(deleted)}
        </span>
      )}
    </button>
  )
}
