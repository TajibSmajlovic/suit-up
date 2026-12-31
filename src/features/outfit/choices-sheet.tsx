import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { ACCESSORY_SLOTS, isAccessorySlot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { choose, unlockAll, type Look, type Plan } from '@/domain/plan.ts'
import type { OptionalSlot } from '@/domain/situation.ts'
import { copy } from '@/lib/copy.ts'

import type { RenderDrawing } from './outfit-list.tsx'
import { decisionOn, itemIn } from './outfit-text.ts'

type ChoicesSheetProps = {
  pairing: boolean
  preferences: ReactNode
  plan: Plan
  look: Look
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  drawing: RenderDrawing
  onChange: (plan: Plan) => void
}

/** What Suit up decided about layers and accessories, and why. A tap turns a decision around. */
export function ChoicesSheet(props: ChoicesSheetProps) {
  const { plan, look, isOpen, onOpenChange, onChange } = props
  const { items, locked } = look.situation
  const isOwned = (slot: OptionalSlot) => items.some((item) => slotOf(item) === slot)

  return (
    <Sheet
      title={props.pairing ? copy.preferences.avoid : copy.choices.title}
      text={props.pairing ? copy.preferences.manage : copy.choices.text}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      {props.pairing ? (
        props.preferences
      ) : (
        <>
          <ul className="-mx-2 grid grid-cols-2 gap-2">
            {(['middle', 'outer'] as const).filter(isOwned).map((slot) => (
              <ChoiceTile key={slot} slot={slot} {...props} />
            ))}
          </ul>
          <ul className="-mx-2 mt-2 grid grid-cols-3 gap-2">
            {ACCESSORY_SLOTS.filter(isOwned).map((slot) => (
              <ChoiceTile key={slot} slot={slot} {...props} />
            ))}
          </ul>
          {props.preferences}
          <div className="mt-5 flex gap-2">
            {locked.length > 0 && (
              <Button variant="secondary" onClick={() => onChange(unlockAll(plan))}>
                {copy.outfit.unlockAll}
              </Button>
            )}
            <Button className="flex-1" onClick={() => onOpenChange(false)}>
              {copy.choices.done}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  )
}

type ChoiceTileProps = Omit<ChoicesSheetProps, 'isOpen' | 'onOpenChange'> & { slot: OptionalSlot }

function ChoiceTile({ slot, plan, look, drawing, onChange }: ChoiceTileProps) {
  const choice = look.situation.choices[slot]
  const worn = itemIn(slot, look)
  const example: Item | undefined =
    worn ?? look.situation.items.find((item) => slotOf(item) === slot)

  return (
    <li className="flex">
      <button
        type="button"
        aria-pressed={worn !== undefined}
        onClick={() =>
          onChange(choose(plan, look, slot, choice ? undefined : worn ? 'without' : 'wear'))
        }
        className={`flex w-full press flex-col items-center rounded-2xl border-2 px-1.5 py-2.5 text-center ${worn ? 'bg-card' : 'bg-card/35'} ${choice ? 'border-primary' : 'border-transparent'}`}
      >
        <span className={worn ? '' : 'opacity-35 grayscale'}>
          {example && drawing(example, 'h-14 w-20')}
        </span>
        <span className="mt-1.5 font-semibold">
          {isAccessorySlot(slot) ? copy.types[slot] : copy.choices.layers[slot]}
        </span>
        <span className={`text-sm ${choice ? 'font-bold' : 'text-muted-foreground'}`}>
          {decisionOn(slot, look)}
        </span>
      </button>
    </li>
  )
}
