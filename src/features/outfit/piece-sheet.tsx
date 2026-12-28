import { useState, type ReactNode } from 'react'

import { LockIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { dress } from '@/domain/figure.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { choose, replace, toggleLock, type Look, type Plan } from '@/domain/plan.ts'
import { OPTIONAL_SLOTS } from '@/domain/situation.ts'
import { copy, joinFacts } from '@/lib/copy.ts'

import { Figure } from './figure.tsx'
import type { RenderDrawing } from './outfit-list.tsx'

type PieceSheetProps = {
  plan: Plan
  look: Look
  /** It stays while the sheet closes, so that the sheet does not empty before it is gone. */
  item: Item
  /** The day it was last worn, in words. */
  lastWorn: string | undefined
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  drawing: RenderDrawing
  link: ReactNode
  onReplace: (next: Item) => void
  onChange: (plan: Plan) => void
}

/** One item of the outfit, and what can be done about it. */
export function PieceSheet(props: PieceSheetProps) {
  const { plan, look, item, lastWorn, isOpen, onOpenChange, drawing, link } = props
  const { onReplace, onChange } = props
  const [withoutOther, setWithoutOther] = useState<Item>()
  const isLocked = look.situation.locked.includes(item.id)
  const slot = slotOf(item)
  const optionalSlot = OPTIONAL_SLOTS.find((optional) => optional === slot)

  const layers = dress(look.outfit, look.accessories)
  const focused = layers?.find((layer) => layer.item.id === item.id)?.item

  function showNext() {
    const replaced = replace(plan, look, item)
    if (!replaced) {
      setWithoutOther(item)
      return
    }

    onChange(replaced.plan)
    onReplace(replaced.next)
  }

  return (
    <Sheet title={item.name} isOpen={isOpen} onOpenChange={onOpenChange}>
      {layers && focused ? (
        <Figure layers={layers} focused={focused} className="h-52 w-full" />
      ) : (
        drawing(item, 'h-52 w-full')
      )}
      <p className="mt-4 text-center text-muted-foreground">{factsOf(item)}</p>
      <p className="text-center text-muted-foreground">
        {lastWorn ? copy.item.lastWorn(lastWorn) : copy.item.neverWorn}
      </p>
      <output className="block text-center text-muted-foreground">
        {withoutOther === item && copy.outfit.noOther}
      </output>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button
          variant={isLocked ? 'primary' : 'secondary'}
          aria-pressed={isLocked}
          onClick={() => onChange(toggleLock(plan, item.id))}
          className="px-4"
        >
          <LockIcon />
          {isLocked ? copy.outfit.locked : copy.outfit.lock}
        </Button>
        <Button variant="secondary" onClick={showNext} className="px-4">
          {copy.outfit.replace}
        </Button>
        {optionalSlot && (
          <Button
            variant="secondary"
            onClick={() => {
              onOpenChange(false)
              onChange(choose(plan, look, optionalSlot, 'without'))
            }}
            className="px-4"
          >
            {copy.outfit.without}
          </Button>
        )}
      </div>
      <div className="mt-2 flex justify-center">{link}</div>
    </Sheet>
  )
}

const factsOf = (item: Item) =>
  joinFacts([
    copy.types[item.type],
    'warmth' in item && copy.item.warmth(copy.warmths[item.warmth]),
    copy.formalities[item.formality].name,
  ])
