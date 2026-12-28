import { useState, type ReactNode } from 'react'

import { LockIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { TAB, TAB_NAME } from '@/components/ui/tab.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { choose, replace, toggleLock, type Look, type Plan } from '@/domain/plan.ts'
import { OPTIONAL_SLOTS } from '@/domain/situation.ts'
import { copy, joinFacts } from '@/lib/copy.ts'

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
  /** Nothing for an item without a photo. */
  photo: (item: Item, className: string) => ReactNode
  link: ReactNode
  onReplace: (next: Item) => void
  onChange: (plan: Plan) => void
}

/** One item of the outfit, and what can be done about it. */
export function PieceSheet(props: PieceSheetProps) {
  const { plan, look, item, lastWorn, isOpen, onOpenChange, drawing, photo, link } = props
  const { onReplace, onChange } = props
  const [withoutOther, setWithoutOther] = useState<Item>()
  // The sheet forgets what is inside it when it closes, and the choice also holds for the next piece.
  const [pictureKind, setPictureKind] = useState<PictureKind>('drawing')
  const isLocked = look.situation.locked.includes(item.id)
  const slot = slotOf(item)
  const optionalSlot = OPTIONAL_SLOTS.find((optional) => optional === slot)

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
      <PiecePictures
        item={item}
        drawing={drawing}
        photo={photo}
        chosen={pictureKind}
        onChoose={setPictureKind}
      />
      <p className="mt-2 text-center text-muted-foreground">{factsOf(item)}</p>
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

/** What the photo shows is as large as the drawing, so nothing around it moves when they change places. */
const PICTURE = 'h-52 w-full'

type PiecePicturesProps = Pick<PieceSheetProps, 'item' | 'drawing' | 'photo'> & {
  chosen: PictureKind
  onChoose: (kind: PictureKind) => void
}

/** The drawing, and the photo one tap away. */
function PiecePictures({ item, drawing, photo, chosen, onChoose }: PiecePicturesProps) {
  if (!item.photoId) return drawing(item, PICTURE)

  const other = chosen === 'drawing' ? 'photo' : 'drawing'
  const shown = (kind: PictureKind) =>
    `col-start-1 row-start-1 fade ${kind === chosen ? '' : 'opacity-0'}`

  return (
    <>
      <button
        type="button"
        aria-label={copy.item[other === 'photo' ? 'showPhoto' : 'showDrawing']}
        onClick={() => onChoose(other)}
        className="grid w-full"
      >
        <span className={shown('drawing')}>{drawing(item, PICTURE)}</span>
        <span className={shown('photo')}>{photo(item, PICTURE)}</span>
      </button>
      <fieldset aria-label={copy.outfit.pictures.label} className="mt-2 flex justify-center gap-6">
        {PICTURE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={kind === chosen}
            onClick={() => onChoose(kind)}
            className={TAB}
          >
            <span className={TAB_NAME}>{copy.outfit.pictures[kind]}</span>
          </button>
        ))}
      </fieldset>
    </>
  )
}

const PICTURE_KINDS = ['drawing', 'photo'] as const
type PictureKind = (typeof PICTURE_KINDS)[number]

const factsOf = (item: Item) =>
  joinFacts([
    copy.types[item.type],
    'warmth' in item && copy.item.warmth(copy.warmths[item.warmth]),
    copy.formalities[item.formality].name,
  ])
