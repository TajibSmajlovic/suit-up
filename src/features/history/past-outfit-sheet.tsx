import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import type { PastOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'
import { namePastDay } from '@/lib/days.ts'

import type { RenderDrawing } from './history-list.tsx'

type PastOutfitSheetProps = {
  /** It stays while the sheet closes, so that the sheet does not empty before it is gone. */
  outfit: PastOutfit
  today: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  drawing: RenderDrawing
  onRemove: () => void
}

export function PastOutfitSheet(props: PastOutfitSheetProps) {
  const { outfit, today, isOpen, onOpenChange, drawing, onRemove } = props
  const { worn, pieces, accessories, deleted } = outfit

  return (
    <Sheet
      title={copy.occasions[worn.occasion]}
      text={copy.history.wornOn(namePastDay(worn.day, today), worn.part === 'night')}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <ul>
        {[...pieces, ...accessories].map((item) => (
          <li key={item.id}>
            <Link
              to="/wardrobe/$itemId"
              params={{ itemId: item.id }}
              search={{ from: 'history' }}
              className="flex min-h-16 press items-center gap-4 py-1.5"
            >
              {drawing(item, 'h-14 w-14 shrink-0')}
              <span className="min-w-0 font-medium wrap-anywhere">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {deleted > 0 && <p className="mt-2 text-muted-foreground">{copy.history.deleted(deleted)}</p>}
      <Button variant="secondary" onClick={onRemove} className="mt-5 w-full">
        {copy.history.remove}
      </Button>
    </Sheet>
  )
}
